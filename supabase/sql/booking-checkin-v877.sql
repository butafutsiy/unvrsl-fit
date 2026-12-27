-- Weekly self-booking and check-in delivery. Apply after v862 journal and v712 check-in migrations.
-- All published times are explicitly selected by the coach; empty calendar cells are NOT availability.
begin;
create table if not exists public.unvrsl_booking_weeks_v877 (
 id uuid primary key default gen_random_uuid(),
 trainer_id uuid not null references auth.users(id) on delete cascade,
 week_start date not null check(extract(isodow from week_start)=1),
 slots jsonb not null default '[]'::jsonb check(jsonb_typeof(slots)='array' and jsonb_array_length(slots)<=70),
 updated_at timestamptz not null default now(),
 unique(trainer_id,week_start)
);
create table if not exists public.unvrsl_bookings_v877 (
 id uuid primary key default gen_random_uuid(),
 week_id uuid not null references public.unvrsl_booking_weeks_v877(id) on delete cascade,
 trainer_id uuid not null references auth.users(id) on delete cascade,
 offline_client_id uuid not null references public.offline_clients(id) on delete cascade,
 session_date date not null,
 session_time time not null,
 created_at timestamptz not null default now(),
 state text not null default 'booked' check(state in ('booked','closed'))
);
create unique index if not exists unvrsl_bookings_active_slot_v877 on public.unvrsl_bookings_v877(trainer_id,session_date,session_time) where state='booked';
create table if not exists public.unvrsl_booking_outbox_v877 (
 id uuid primary key default gen_random_uuid(),
 event_key text not null unique,
 kind text not null check(kind in ('booking_client','booking_trainer','checkin_offline','checkin_online')),
 trainer_id uuid not null references auth.users(id) on delete cascade,
 offline_client_id uuid references public.offline_clients(id) on delete cascade,
 client_user_id uuid references auth.users(id) on delete cascade,
 booking_id uuid references public.unvrsl_bookings_v877(id) on delete cascade,
 link_id uuid references public.offline_progress_view_links(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','claimed','sent','skipped','failed')),
 attempts integer not null default 0,
 next_attempt_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '48 hours',
 finished_at timestamptz
);
create index if not exists unvrsl_booking_outbox_pending_v877 on public.unvrsl_booking_outbox_v877(next_attempt_at,created_at) where status='pending';
alter table public.unvrsl_booking_weeks_v877 enable row level security;
alter table public.unvrsl_bookings_v877 enable row level security;
alter table public.unvrsl_booking_outbox_v877 enable row level security;
revoke all on public.unvrsl_booking_weeks_v877,public.unvrsl_bookings_v877,public.unvrsl_booking_outbox_v877 from public,anon,authenticated,service_role;
grant select,insert,update on public.unvrsl_booking_weeks_v877,public.unvrsl_bookings_v877,public.unvrsl_booking_outbox_v877 to service_role;
-- Do not advertise times within one hour of another real calendar entry. Paused
-- and moved-away entries do not occupy their ghost/original time, but the moved
-- target does. Re-check actual saved state at reservation time, not just publish.
create or replace function public.unvrsl_booking_free_v877(p_body jsonb,p_date date,p_time time)
returns boolean language sql stable set search_path='' as $f$
 select p_time between time '06:00' and time '23:00' and extract(second from p_time)=0 and ((p_date+p_time) at time zone 'Asia/Irkutsk')>now()
 and not exists(
  select 1 from jsonb_array_elements(p_body->'sessions') s
  left join lateral (select c from jsonb_array_elements(p_body->'clients') c where c->>'id'=s->>'clientId' limit 1) m on true
  where s->>'date'=p_date::text and s->>'status' is distinct from 'cancelled'
    and (s->>'status'<>'planned' or m.c is null or not public.offline_journal_paused_at_v861(m.c,p_date))
    and case when s->>'time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
       then abs(extract(epoch from ((s->>'time')::time-p_time)))<3600 else true end
 )
$f$;
revoke all on function public.unvrsl_booking_free_v877(jsonb,date,time) from public,anon,authenticated;
grant execute on function public.unvrsl_booking_free_v877(jsonb,date,time) to service_role;
-- Owner-only coach endpoint. No table access or direct edits from the browser.
-- A NULL p_slots reads the existing published draft; [] closes the link.
create or replace function public.unvrsl_booking_coach_v877(p_week date,p_slots jsonb default null,p_revision integer default null)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare
 u uuid:=auth.uid(); today date:=(now() at time zone 'Asia/Irkutsk')::date;
 j public.offline_journal_state_v786; w public.unvrsl_booking_weeks_v877;
 v jsonb; d date; t time; accepted jsonb:='[]'::jsonb;
begin
 if u is null or not exists(select 1 from public.profiles p where p.id=u and p.role='trainer') then raise exception 'forbidden' using errcode='42501';end if;
 if p_week is null or extract(isodow from p_week)<>1 or p_week+6<today or p_week>today+35 then raise exception 'invalid_week' using errcode='22023';end if;
 select * into j from public.offline_journal_state_v786 where trainer_id=u for update;
 if not found then raise exception 'journal_unavailable' using errcode='42501';end if;
 if p_slots is not null then
  if p_revision is distinct from j.revision then raise exception 'journal_changed' using errcode='40001'; end if;
  if jsonb_typeof(p_slots) is distinct from 'array' or jsonb_array_length(p_slots)>70 or length(p_slots::text)>8192 then raise exception 'invalid_slots' using errcode='22023';end if;
  for v in select value from jsonb_array_elements(p_slots) loop
   if jsonb_typeof(v) is distinct from 'object' or coalesce(v->>'date','') !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' or coalesce(v->>'time','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'invalid_slot' using errcode='22023';end if;
   d:=(v->>'date')::date;t:=(v->>'time')::time;
   if d<p_week or d>p_week+6 or not public.unvrsl_booking_free_v877(j.payload,d,t)
      or exists(select 1 from public.unvrsl_bookings_v877 b where b.trainer_id=u and b.state='booked' and b.session_date=d and abs(extract(epoch from b.session_time-t))<3600)
      or exists(select 1 from jsonb_array_elements(accepted) a where a->>'date'=d::text and abs(extract(epoch from ((a->>'time')::time-t)))<3600)
   then raise exception 'slot_unavailable' using errcode='22023';end if;
   accepted:=accepted||jsonb_build_array(jsonb_build_object('date',d,'time',left(t::text,5)));
  end loop;
  insert into public.unvrsl_booking_weeks_v877(trainer_id,week_start,slots) values(u,p_week,accepted)
  on conflict(trainer_id,week_start) do update set slots=excluded.slots,updated_at=now() returning * into w;
 else
  select * into w from public.unvrsl_booking_weeks_v877 where trainer_id=u and week_start=p_week;
 end if;
 return jsonb_build_object('id',w.id,'week',p_week,'revision',j.revision,'slots',
  coalesce((select jsonb_agg(a order by a->>'date',a->>'time') from jsonb_array_elements(coalesce(w.slots,'[]'::jsonb)) a where public.unvrsl_booking_free_v877(j.payload,(a->>'date')::date,(a->>'time')::time) and not exists(select 1 from public.unvrsl_bookings_v877 b where b.trainer_id=u and b.state='booked' and b.session_date=(a->>'date')::date and abs(extract(epoch from b.session_time-(a->>'time')::time))<3600)),'[]'::jsonb));
end $f$;
revoke all on function public.unvrsl_booking_coach_v877(date,jsonb,integer) from public,anon,authenticated,service_role;
grant execute on function public.unvrsl_booking_coach_v877(date,jsonb,integer) to authenticated;
-- Only the Edge Function with verified Telegram initData may invoke this RPC.
-- All reservations serialize on the same journal row as trainer edits. A slot
-- is booked at most once; no payments/balance changes; a one-off never repeats.
create or replace function public.unvrsl_booking_access_v877(p_week_id uuid,p_tg bigint,p_action text,p_date date default null,p_time time default null)
returns jsonb language plpgsql security invoker set search_path='' as $f$
declare
 w public.unvrsl_booking_weeks_v877; j public.offline_journal_state_v786;
 l public.offline_progress_view_links; c jsonb; count_links integer; b public.unvrsl_bookings_v877;
 body jsonb; sid text; entry jsonb; today date:=(now() at time zone 'Asia/Irkutsk')::date;
begin
 if p_tg is null or p_tg<=0 or p_action not in ('read','book') then return null;end if;
 select * into w from public.unvrsl_booking_weeks_v877 where id=p_week_id;
 if not found or w.week_start+6<today then return null;end if;
 if p_action='book' then
  select * into j from public.offline_journal_state_v786 where trainer_id=w.trainer_id for update;
  if not found then return null;end if;
  select * into w from public.unvrsl_booking_weeks_v877 where id=p_week_id for update;
 else
  select * into j from public.offline_journal_state_v786 where trainer_id=w.trainer_id;
  if not found then return null;end if;
  select * into w from public.unvrsl_booking_weeks_v877 where id=p_week_id;
 end if;
 if not found then return null;end if;
 body:=j.payload;
 select count(distinct x.offline_client_id) into count_links from public.offline_progress_view_links x
 join public.offline_clients o on o.id=x.offline_client_id and o.trainer_id=x.trainer_id and o.archived_at is null
 where x.trainer_id=w.trainer_id and x.telegram_id=p_tg and x.revoked_at is null and x.expires_at>now();
 if count_links=1 then
  select x.* into l from public.offline_progress_view_links x
  join public.offline_clients o on o.id=x.offline_client_id and o.trainer_id=x.trainer_id and o.archived_at is null
  where x.trainer_id=w.trainer_id and x.telegram_id=p_tg and x.revoked_at is null and x.expires_at>now()
  order by x.updated_at desc,x.id limit 1;
  if p_action='book' and l.id is not null then
   select x.* into l from public.offline_progress_view_links x where x.id=l.id and x.telegram_id=p_tg and x.revoked_at is null and x.expires_at>now() for update;
   if l.id is not null then
    perform 1 from public.offline_clients o where o.id=l.offline_client_id and o.trainer_id=w.trainer_id and o.archived_at is null for share;
    if not found then l:=null;end if;
   end if;
  end if;
  select a into c from jsonb_array_elements(body->'clients') a where a->>'profileId'=l.offline_client_id::text limit 1;
 end if;
 if p_action='read' then
  return jsonb_build_object('week',w.week_start,'canBook',c is not null,'slots',
   coalesce((select jsonb_agg(a order by a->>'date',a->>'time') from jsonb_array_elements(w.slots) a
    where public.unvrsl_booking_free_v877(body,(a->>'date')::date,(a->>'time')::time)
    and (c is null or not public.offline_journal_paused_at_v861(c,(a->>'date')::date))
    and not exists(select 1 from public.unvrsl_bookings_v877 t where t.trainer_id=w.trainer_id and t.state='booked' and t.session_date=(a->>'date')::date and abs(extract(epoch from t.session_time-(a->>'time')::time))<3600)),'[]'::jsonb));
 end if;
 if c is null then return jsonb_build_object('status','profile_required');end if;
 if p_date is null or p_time is null or extract(second from p_time)<>0 or p_date<w.week_start or p_date>w.week_start+6 then return jsonb_build_object('status','unavailable');end if;
 select * into b from public.unvrsl_bookings_v877 where trainer_id=w.trainer_id and state='booked' and session_date=p_date and session_time=p_time;
 if found then
  if b.offline_client_id=l.offline_client_id and exists(select 1 from jsonb_array_elements(body->'sessions') r where r->>'id'=b.id::text and r->>'status'='planned' and r->>'date'=p_date::text and r->>'time'=left(p_time::text,5)) then
   return jsonb_build_object('status','booked','date',p_date,'time',left(p_time::text,5));
  end if;
  return jsonb_build_object('status','unavailable');
 end if;
 if not (w.slots @> jsonb_build_array(jsonb_build_object('date',p_date,'time',left(p_time::text,5))))
    or public.offline_journal_paused_at_v861(c,p_date)
    or not public.unvrsl_booking_free_v877(body,p_date,p_time)
    or exists(select 1 from public.unvrsl_bookings_v877 x where x.trainer_id=w.trainer_id and x.state='booked' and x.session_date=p_date and abs(extract(epoch from x.session_time-p_time))<3600)
 then return jsonb_build_object('status','unavailable');end if;
 insert into public.unvrsl_bookings_v877(week_id,trainer_id,offline_client_id,session_date,session_time)
 values(w.id,w.trainer_id,l.offline_client_id,p_date,p_time) returning * into b;
 sid:=b.id::text;
 body:=jsonb_set(body,'{sessions}',(body->'sessions')||jsonb_build_array(jsonb_build_object(
   'id',sid,'clientId',c->>'id','date',p_date,'time',left(p_time::text,5),'status','planned','scopeMode','once','scopeOrigin',null,'bookingId',b.id)));
 entry:=jsonb_build_object('id','schedule:'||sid,'date',p_date,'clientId',c->>'id','title','Самостоятельная запись',
  'scope','once','details',(c->>'name')||' · '||left(p_time::text,5)||' · без списания');
 body:=jsonb_set(body,'{history}',(body->'history')||jsonb_build_array(entry));
 -- Claimed slots are removed from the advertised list. A later cancellation
 -- only allows re-opening after an explicit coach publication.
 update public.unvrsl_booking_weeks_v877 set slots=coalesce((select jsonb_agg(a) from jsonb_array_elements(w.slots) a where a->>'date'<>p_date::text or a->>'time'<>left(p_time::text,5)),'[]'::jsonb),updated_at=now() where id=w.id;
 update public.offline_journal_state_v786 set payload=body,revision=revision+1,updated_at=now() where trainer_id=w.trainer_id;
 insert into public.unvrsl_booking_outbox_v877(event_key,kind,trainer_id,offline_client_id,booking_id,link_id)
 values('booking:client:'||sid,'booking_client',w.trainer_id,l.offline_client_id,b.id,l.id),
       ('booking:trainer:'||sid,'booking_trainer',w.trainer_id,l.offline_client_id,b.id,null)
 on conflict(event_key) do nothing;
 return jsonb_build_object('status','booked','date',p_date,'time',left(p_time::text,5));
end $f$;
revoke all on function public.unvrsl_booking_access_v877(uuid,bigint,text,date,time) from public,anon,authenticated,service_role;
grant execute on function public.unvrsl_booking_access_v877(uuid,bigint,text,date,time) to service_role;
-- Booked records follow journal cancellation/move; history remains immutable.
-- No automatic re-opening of an advertised slot.
create or replace function public.unvrsl_booking_close_changed_v877()
returns trigger language plpgsql security definer set search_path='' as $f$
begin
 update public.unvrsl_bookings_v877 b set state='closed' where b.trainer_id=new.trainer_id and b.state='booked'
 and not exists(select 1 from jsonb_array_elements(new.payload->'sessions') s where s->>'id'=b.id::text and s->>'status'='planned'
  and s->>'date'=b.session_date::text and s->>'time'=left(b.session_time::text,5));
 return new;
end $f$;
revoke all on function public.unvrsl_booking_close_changed_v877() from public,anon,authenticated,service_role;
drop trigger if exists booking_close_changed_v877 on public.offline_journal_state_v786;
create trigger booking_close_changed_v877 after update of payload on public.offline_journal_state_v786 for each row execute function public.unvrsl_booking_close_changed_v877();
-- Check-in write and enqueue are one transaction. Re-submitting/editing the same
-- week does not send an additional notification. No ratings, health notes or photos are copied.
create or replace function public.unvrsl_checkin_outbox_v877()
returns trigger language plpgsql security definer set search_path='' as $f$
declare d date; monday date:=(now() at time zone 'Asia/Irkutsk')::date; week date;
begin
 monday:=monday-(extract(isodow from monday)::int-1);
 if TG_TABLE_NAME='checkins' then
  d:=new.checkin_date; if d is null or d<(now() at time zone 'Asia/Irkutsk')::date-1 or d>(now() at time zone 'Asia/Irkutsk')::date+1 then return new;end if;
  monday:=d-(extract(isodow from d)::int-1);
  if new.energy is null or new.recovery is null or new.mood is null or new.motivation is null or new.training_satisfaction is null then return new;end if;
  if TG_OP='UPDATE' and old.energy is not null and old.recovery is not null and old.mood is not null and old.motivation is not null and old.training_satisfaction is not null then return new;end if;
  insert into public.unvrsl_booking_outbox_v877(event_key,kind,trainer_id,client_user_id)
  select 'checkin:online:'||t.trainer_id||':'||new.user_id||':'||monday,'checkin_online',t.trainer_id,new.user_id
  from public.trainer_clients t where t.client_id=new.user_id and t.status='active' and t.archived_at is null and t.trainer_id<>new.user_id
  on conflict(event_key) do nothing;
 else
  if new.kind<>'weekly' or new.offline_client_id is null or new.entry_date<>monday then return new;end if;
  if not exists(select 1 from public.offline_clients o where o.id=new.offline_client_id and o.trainer_id=new.trainer_id and o.archived_at is null) then return new;end if;
  insert into public.unvrsl_booking_outbox_v877(event_key,kind,trainer_id,offline_client_id)
  values('checkin:offline:'||new.trainer_id||':'||new.offline_client_id||':'||monday,'checkin_offline',new.trainer_id,new.offline_client_id)
  on conflict(event_key) do nothing;
 end if;
 return new;
end $f$;
revoke all on function public.unvrsl_checkin_outbox_v877() from public,anon,authenticated,service_role;
drop trigger if exists checkin_outbox_online_v877 on public.checkins;
create trigger checkin_outbox_online_v877 after insert or update on public.checkins for each row execute function public.unvrsl_checkin_outbox_v877();
drop trigger if exists checkin_outbox_offline_v877 on public.unvrsl_client_feedback;
create trigger checkin_outbox_offline_v877 after insert on public.unvrsl_client_feedback for each row execute function public.unvrsl_checkin_outbox_v877();
commit;
