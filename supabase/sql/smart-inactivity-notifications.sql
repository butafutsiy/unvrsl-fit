-- UNVRSL Notify: staged migration, apply only after review in a test environment.
-- Existing clients stay opted out. No calendar entries are required.
begin;
alter table public.unvrsl_telegram_links
  add column if not exists smart_inactivity_enabled boolean not null default false,
  add column if not exists smart_inactivity_since timestamptz,
  add column if not exists smart_inactivity_tone text not null default 'humor'
    check (smart_inactivity_tone in ('humor','neutral')),
  add column if not exists smart_inactivity_paused_until date;
alter table public.unvrsl_telegram_outbox
  drop constraint if exists unvrsl_telegram_outbox_kind_check;
alter table public.unvrsl_telegram_outbox
  add constraint unvrsl_telegram_outbox_kind_check
  check (kind in ('assigned','updated','workout','reminder','inactivity'));
create index if not exists unvrsl_workouts_activity_idx
  on public.workouts (user_id, workout_date desc);
create or replace function public.unvrsl_inactivity_candidates(
  p_recipient uuid default null,
  p_now timestamptz default now(),
  p_window boolean default true
) returns table(recipient uuid,event_key text)
language sql stable security invoker set search_path = ''
as $$
with eligible as (
  select l.user_id, l.smart_inactivity_since, l.smart_inactivity_paused_until,
         l.reminder_time, l.reminder_tz,
         p_now at time zone l.reminder_tz as local_now
  from public.unvrsl_telegram_links l
  where l.notification_enabled and l.smart_inactivity_enabled
    and l.smart_inactivity_since is not null
    and (p_recipient is null or l.user_id=p_recipient)
    and exists (select 1 from pg_catalog.pg_timezone_names z where z.name=l.reminder_tz)
), activity as (
  select e.*, h.last_workout, h.gap_count, h.typical_gap,
    greatest(h.last_workout,
      (e.smart_inactivity_since at time zone e.reminder_tz)::date,
      e.smart_inactivity_paused_until) as anchor_date
  from eligible e
  cross join lateral (
    select max(x.workout_date) as last_workout,
      count(x.gap) as gap_count,
      percentile_cont(0.5) within group (order by x.gap)
        filter (where x.gap is not null) as typical_gap
    from (
      select d.workout_date,
        d.workout_date-lag(d.workout_date) over(order by d.workout_date) as gap
      from (
        select distinct w.workout_date from public.workouts w
        where w.user_id=e.user_id and w.workout_date<=e.local_now::date
        order by w.workout_date desc limit 8
      ) d
    ) x
  ) h
  where (e.smart_inactivity_paused_until is null or e.local_now::date>e.smart_inactivity_paused_until)
    and (not p_window or (
      e.local_now::time >= least(time '20:00',greatest(e.reminder_time,time '09:00'))
      and e.local_now::time < least(
        least(time '20:00',greatest(e.reminder_time,time '09:00')) + interval '1 hour',time '21:00')
    ))
), due as (
  select a.*, case when a.gap_count>=3 then greatest(3,least(8,ceil(a.typical_gap)::int+1)) else 3 end as first_day,
    a.local_now::date-a.anchor_date as elapsed
  from activity a
)
select d.user_id, 'inactivity:' ||
  floor(extract(epoch from d.smart_inactivity_since)*1000)::bigint::text || ':' ||
  d.anchor_date::text || ':' ||
  case when d.last_workout is null then 'start' else 'return' end || ':' || s.stage::text
from due d
cross join lateral (
  select max(t.stage) as stage from (values (3,0),(5,2),(7,4),(10,7),(14,11),(21,18),(30,27)) t(stage,extra)
  where d.elapsed>=d.first_day+t.extra
) s
where s.stage is not null;
$$;
revoke all on function public.unvrsl_inactivity_candidates(uuid,timestamptz,boolean) from public,anon,authenticated;
grant execute on function public.unvrsl_inactivity_candidates(uuid,timestamptz,boolean) to service_role;
create or replace function public.unvrsl_enqueue_inactivity_notifications()
returns integer language sql volatile security invoker set search_path = ''
as $$
  with inserted as (
    insert into public.unvrsl_telegram_outbox(recipient,event_key,kind)
    select c.recipient,c.event_key,'inactivity'
    from public.unvrsl_inactivity_candidates() c
    where not exists (
      select 1 from public.unvrsl_telegram_outbox o
      where o.recipient=c.recipient and o.kind='inactivity'
        and o.status='sent' and o.finished_at>now()-interval '36 hours'
    ) and not exists (
      select 1 from public.unvrsl_telegram_outbox o
      where o.recipient=c.recipient and o.kind='reminder'
        and o.status in ('pending','claimed','sent')
        and coalesce(o.finished_at,o.created_at)>now()-interval '12 hours'
    )
    on conflict (recipient,event_key) do nothing returning 1
  ) select count(*)::int from inserted;
$$;
revoke all on function public.unvrsl_enqueue_inactivity_notifications() from public,anon,authenticated;
grant execute on function public.unvrsl_enqueue_inactivity_notifications() to service_role;
create or replace function public.unvrsl_inactivity_event_valid(p_recipient uuid,p_event_key text)
returns boolean language sql stable security invoker set search_path = ''
as $$
  select exists (
    select 1 from public.unvrsl_inactivity_candidates(p_recipient,now(),false) c
    where c.event_key=p_event_key
  ) and not exists (
    select 1 from public.unvrsl_telegram_outbox o
    where o.recipient=p_recipient and o.status='sent' and
      ((o.kind='inactivity' and o.finished_at>now()-interval '36 hours') or
       (o.kind='reminder' and o.finished_at>now()-interval '12 hours'))
  );
$$;
revoke all on function public.unvrsl_inactivity_event_valid(uuid,text) from public,anon,authenticated;
grant execute on function public.unvrsl_inactivity_event_valid(uuid,text) to service_role;
commit;
