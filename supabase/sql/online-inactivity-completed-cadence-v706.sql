CREATE OR REPLACE FUNCTION public.unvrsl_inactivity_candidates(p_recipient uuid DEFAULT NULL::uuid, p_now timestamp with time zone DEFAULT now(), p_window boolean DEFAULT true)
 RETURNS TABLE(recipient uuid, event_key text)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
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
  select e.*, h.last_workout, h.gap_count, h.typical_gap, h.normal_gap,
    greatest(h.last_workout,
      (e.smart_inactivity_since at time zone e.reminder_tz)::date,
      e.smart_inactivity_paused_until) as anchor_date
  from eligible e
  cross join lateral (
    with days as (
      select distinct w.workout_date from public.workouts w
      where w.user_id=e.user_id and w.workout_date<=e.local_now::date
        and w.completed_sets>0
        and case when jsonb_typeof(w.payload->'ended')='number' then (w.payload->>'ended')::numeric>0
                 else w.payload->'ended'='true'::jsonb end
      order by w.workout_date desc limit 8
    ), gaps as (
      select d.workout_date,d.workout_date-lag(d.workout_date) over(order by d.workout_date) as gap
      from days d
    ), summary as (
      select max(g.workout_date) as last_workout,count(g.gap) as gap_count,
        percentile_cont(0.5) within group(order by g.gap) filter(where g.gap is not null) as typical_gap
      from gaps g
    )
    select s.*,coalesce((select max(g.gap) from gaps g
      where g.gap<=greatest(3,ceil(s.typical_gap*1.5))),s.typical_gap,2)::numeric as normal_gap
    from summary s
  ) h
  where (e.smart_inactivity_paused_until is null or e.local_now::date>e.smart_inactivity_paused_until)
    and (not p_window or (
      e.local_now::time >= least(time '20:00',greatest(e.reminder_time,time '09:00'))
      and e.local_now::time < least(
        least(time '20:00',greatest(e.reminder_time,time '09:00')) + interval '1 hour',time '21:00')
    ))
), due as (
  select a.*, greatest(3,case when a.gap_count>=3 then ceil(a.normal_gap)::int+1 else 3 end) as first_day,
    case when a.gap_count>=3 then greatest(2,ceil(a.typical_gap)::int) else 2 end as cadence,
    a.local_now::date-a.anchor_date as elapsed
  from activity a
)
select d.user_id, 'inactivity:' ||
  floor(extract(epoch from d.smart_inactivity_since)*1000)::bigint::text || ':' ||
  d.anchor_date::text || ':' ||
  case when d.last_workout is null then 'start' else 'return' end || ':' || s.stage::text
from due d
cross join lateral (
  select max(t.stage) as stage from (values (3,0,0),(5,2,1),(7,4,2),(10,7,3),(14,11,4),(21,18,5),(30,27,6)) t(stage,extra,missed)
  where d.elapsed>=d.first_day+greatest(t.extra,t.missed*d.cadence)
) s
where s.stage is not null;
$function$
