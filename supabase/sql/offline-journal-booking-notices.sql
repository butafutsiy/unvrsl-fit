-- Apply after booking-checkin-v877.sql and before deploying the notify worker.
begin;

alter table public.unvrsl_booking_outbox_v877
  add column if not exists journal_sessions jsonb;
alter table public.unvrsl_booking_outbox_v877
  drop constraint if exists unvrsl_booking_outbox_v877_kind_check;
alter table public.unvrsl_booking_outbox_v877
  add constraint unvrsl_booking_outbox_v877_kind_check
  check (kind in ('booking_client','booking_trainer','checkin_offline','checkin_online','journal_client'));

create or replace function public.unvrsl_offline_journal_booking_notices()
returns trigger language plpgsql security definer set search_path='' as $fn$
begin
  if auth.uid() is distinct from new.trainer_id then
    return new;
  end if;
  if new.payload->'sessions' is not distinct from old.payload->'sessions' then
    return new;
  end if;

  with old_slots as materialized (
    select s->>'clientId' as client_id, s->>'date' as day, s->>'time' as clock
    from jsonb_array_elements(coalesce(old.payload->'sessions','[]'::jsonb)) s
    where s->>'status'='planned'
  ), added as (
    select p.id as profile_id, s->>'date' as day, s->>'time' as clock,
           min(s->>'id') as session_id
    from jsonb_array_elements(new.payload->'sessions') s
    join lateral jsonb_array_elements(new.payload->'clients') c on c->>'id'=s->>'clientId'
    join public.offline_clients p on p.id::text=c->>'profileId'
      and p.trainer_id=new.trainer_id and p.archived_at is null
    left join old_slots o on o.client_id=s->>'clientId'
      and o.day=s->>'date' and o.clock=s->>'time'
    where o.client_id is null and s->>'status'='planned'
      and s->>'bookingId' is null and s->>'id' is not null
      and s->>'date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      and s->>'time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      and (s->>'date')||'T'||(s->>'time') > to_char(now() at time zone 'Asia/Irkutsk','YYYY-MM-DD"T"HH24:MI')
    group by p.id,s->>'date',s->>'time'
  ), grouped as (
    select profile_id,jsonb_agg(jsonb_build_object('id',session_id,'date',day,'time',clock)
      order by day,clock) as slots from added group by profile_id
  )
  insert into public.unvrsl_booking_outbox_v877
    (event_key,kind,trainer_id,offline_client_id,link_id,journal_sessions)
  select 'journal:client:'||new.trainer_id||':'||new.revision||':'||g.profile_id,
    'journal_client',new.trainer_id,g.profile_id,l.id,g.slots
  from grouped g
  join lateral (
    select x.id from public.offline_progress_view_links x
    where x.trainer_id=new.trainer_id and x.offline_client_id=g.profile_id
      and x.telegram_id is not null and x.notify_enabled
      and x.revoked_at is null and x.expires_at>now()
    order by x.expires_at desc,x.id limit 1
  ) l on true
  on conflict (event_key) do nothing;
  return new;
end;
$fn$;
revoke all on function public.unvrsl_offline_journal_booking_notices()
  from public,anon,authenticated,service_role;

drop trigger if exists offline_journal_booking_notices on public.offline_journal_state_v786;
create trigger offline_journal_booking_notices
  after update of payload on public.offline_journal_state_v786
  for each row execute function public.unvrsl_offline_journal_booking_notices();

commit;
