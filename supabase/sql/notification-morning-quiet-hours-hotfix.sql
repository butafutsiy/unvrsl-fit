-- Only a pre-workout reminder eligible under quiet hours may replace a nearby morning reminder.
-- Regression (Asia/Irkutsk, both toggles on, morning 07:00):
-- Workout 09:45 => morning at 07:00, workout 10:00 => only the three-hour reminder at 07:00.
CREATE OR REPLACE FUNCTION public.offline_notification_due_v705(p_now timestamp with time zone)
 RETURNS TABLE(link_id uuid, telegram_id bigint, kind text, due_at timestamp with time zone, expires_at timestamp with time zone, session_start timestamp with time zone, reason text, tone text)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with cfg as (
 select r.*,l.id lid,l.telegram_id tid,l.notification_preferences prefs,case when l.notification_preferences->>'workout_morning_time' ~ '^((0[7-9]|1[0-9]|2[01]):[0-5][0-9])$' then (l.notification_preferences->>'workout_morning_time')::time else r.workout_morning_time end effective_morning
 from public.offline_notification_rules r join public.offline_clients c on c.id=r.offline_client_id and c.trainer_id=r.trainer_id
 join public.offline_progress_view_links l on l.offline_client_id=c.id and l.trainer_id=c.trainer_id
 where r.enabled and (r.paused_until is null or r.paused_until<(p_now at time zone 'Asia/Irkutsk')::date) and coalesce(l.notification_preferences->>'pause','')<to_char((p_now at time zone 'Asia/Irkutsk')::date,'YYYY-MM-DD') and c.archived_at is null and l.notify_enabled and l.telegram_id is not null and l.revoked_at is null and l.expires_at>p_now
), dates as (
 select ((p_now at time zone 'Asia/Irkutsk')::date + d)::date dt from generate_series(-1,2) d
), occ as (
 select r.*,s.id slot,(d.dt+s.start_time) at time zone 'Asia/Irkutsk' as starts
 from cfg r join public.offline_weekly_slots s on s.trainer_id=r.trainer_id and s.offline_client_id=r.offline_client_id and s.is_active
 join dates d on s.weekday=extract(isodow from d.dt)
 where not exists(select 1 from public.offline_schedule_exceptions e where e.trainer_id=r.trainer_id and e.schedule_slot_id=s.id and e.original_date=d.dt)
 union all
 select r.*,s.id,(e.new_date+e.new_time) at time zone 'Asia/Irkutsk'
 from cfg r join public.offline_weekly_slots s on s.trainer_id=r.trainer_id and s.offline_client_id=r.offline_client_id and s.is_active
 join public.offline_schedule_exceptions e on e.trainer_id=r.trainer_id and e.schedule_slot_id=s.id and e.exception_type='move'
 join dates d on d.dt=e.new_date
), schedule_rows as (

 select distinct on (o.lid,v.kind,v.due) o.lid,o.tid,v.kind,v.due,o.starts,v.reason,o.tone
 from occ o cross join lateral (values
 ('before'::text,case when o.morning_enabled and public.unvrsl_offline_pref_v726(o.prefs,'morning') and not (o.before_minutes is not null and public.unvrsl_offline_pref_v726(o.prefs,'before') and ((o.starts-interval '3 hours') at time zone 'Asia/Irkutsk')::date=(o.starts at time zone 'Asia/Irkutsk')::date and ((o.starts-interval '3 hours') at time zone 'Asia/Irkutsk')::time>=time '07:00' and ((o.starts-interval '3 hours') at time zone 'Asia/Irkutsk')::time<time '22:00' and abs(extract(epoch from (((o.starts-interval '3 hours') at time zone 'Asia/Irkutsk')::time-o.effective_morning)))<1800) then (((o.starts at time zone 'Asia/Irkutsk')::date+o.effective_morning) at time zone 'Asia/Irkutsk') end,'morning'::text,3),
 ('before',case when o.before_minutes is not null and public.unvrsl_offline_pref_v726(o.prefs,'before') then o.starts-interval '3 hours' end,'before_180',2),
 ('after',case when public.unvrsl_offline_pref_v726(o.prefs,'after') then o.starts+make_interval(mins=>o.duration_minutes+o.after_minutes) end,null::text,1)
 ) v(kind,due,reason,priority)
 where v.due is not null
 and (v.reason is distinct from 'morning' or not exists(select 1 from public.offline_notification_pilot p where p.link_id=o.lid and p.reason='morning' and p.kind='before' and p.status in ('claimed','sent') and p.due_at>=((o.starts at time zone 'Asia/Irkutsk')::date::timestamp at time zone 'Asia/Irkutsk') and p.due_at<(((o.starts at time zone 'Asia/Irkutsk')::date+1)::timestamp at time zone 'Asia/Irkutsk')))
 and (v.kind<>'before' or (v.due<o.starts and not exists(select 1 from public.offline_session_events e where e.trainer_id=o.trainer_id and e.offline_client_id=o.offline_client_id and e.event_type='completed' and e.session_date=(o.starts at time zone 'Asia/Irkutsk')::date and e.scheduled_time=(o.starts at time zone 'Asia/Irkutsk')::time)))
 order by o.lid,v.kind,v.due,v.priority,o.starts
), recovery_rows as (
 select r.lid,r.tid,'recovery'::text kind,((p_now at time zone 'Asia/Irkutsk')::date+time '09:00') at time zone 'Asia/Irkutsk' due,null::timestamptz starts,'recovery'::text reason,r.tone
 from cfg r
 where r.recovery_enabled and public.unvrsl_offline_pref_v726(r.prefs,'recovery')
 and exists(select 1 from public.offline_session_events e where e.trainer_id=r.trainer_id and e.offline_client_id=r.offline_client_id and e.event_type='completed' and e.session_date=(p_now at time zone 'Asia/Irkutsk')::date-1)
 and not exists(select 1 from occ o where o.lid=r.lid and (o.starts at time zone 'Asia/Irkutsk')::date=(p_now at time zone 'Asia/Irkutsk')::date)
 and not exists(select 1 from public.offline_session_events e where e.trainer_id=r.trainer_id and e.offline_client_id=r.offline_client_id and e.event_type='completed' and e.session_date=(p_now at time zone 'Asia/Irkutsk')::date)
), last_activity as (
 select r.*,
 greatest(r.active_since,(select max(e.occurred_at) from public.offline_session_events e where e.trainer_id=r.trainer_id and e.offline_client_id=r.offline_client_id and e.event_type='completed' and e.occurred_at<=p_now)) last_training,
 greatest(r.active_since,(select max(m.created_at) from public.offline_client_measurements m where m.trainer_id=r.trainer_id and m.offline_client_id=r.offline_client_id and m.created_at<=p_now),(select max(s.created_at) from public.offline_client_strengths s where s.trainer_id=r.trainer_id and s.offline_client_id=r.offline_client_id and s.created_at<=p_now)) last_records
 from cfg r
), inactivity_rows as (
 select a.lid,a.tid,'inactivity'::text kind,((p_now at time zone 'Asia/Irkutsk')::date+a.inactivity_time) at time zone 'Asia/Irkutsk' due,null::timestamptz starts,case when count(*)=2 then 'both' else min(v.reason) end reason,a.tone
 from last_activity a cross join lateral (values
 ('training'::text,a.last_training,a.inactivity_days),
 ('records'::text,a.last_records,a.records_days)
 ) v(reason,anchor,gap_days)
 where v.gap_days is not null and public.unvrsl_offline_pref_v726(a.prefs,'inactivity')
 and (p_now at time zone 'Asia/Irkutsk')::date >= (v.anchor at time zone 'Asia/Irkutsk')::date+v.gap_days
 and not exists(select 1 from public.offline_notification_pilot p where p.link_id=a.lid and p.kind='inactivity' and p.source='schedule' and p.status='sent' and p.due_at>=v.anchor and p.reason in (v.reason,'both'))
 group by a.lid,a.tid,a.inactivity_time,a.tone
), weekly_pending as (
 select l.id lid,l.telegram_id tid,d.dt,(d.dt+v.send_time) at time zone 'Asia/Irkutsk' due,v.followup,coalesce(r.tone,'humor') tone,
 (not v.followup and coalesce(r.weight_reminder_enabled,true) and public.unvrsl_offline_pref_v726(l.notification_preferences,'weight') and not exists(select 1 from public.offline_client_measurements m where m.trainer_id=c.trainer_id and m.offline_client_id=c.id and m.measure_date between (d.dt-(extract(isodow from d.dt)::int-1)) and d.dt and m.weight_kg>0)) weight_due,
 (coalesce(r.weekly_checkin_enabled,true) and public.unvrsl_offline_pref_v726(l.notification_preferences,'checkin') and not exists(select 1 from public.unvrsl_client_feedback f where f.trainer_id=c.trainer_id and f.offline_client_id=c.id and f.kind='weekly' and f.entry_date between (d.dt-(extract(isodow from d.dt)::int-1)) and d.dt)) checkin_due
 from public.offline_progress_view_links l
 join public.offline_clients c on c.id=l.offline_client_id and c.trainer_id=l.trainer_id
 left join public.offline_notification_rules r on r.offline_client_id=c.id and r.trainer_id=c.trainer_id
 cross join lateral (select (p_now at time zone 'Asia/Irkutsk')::date dt) d
 cross join (values(time '09:00',false),(time '21:00',true)) v(send_time,followup)
 where r.enabled and (r.paused_until is null or r.paused_until<d.dt) and coalesce(l.notification_preferences->>'pause','')<to_char(d.dt,'YYYY-MM-DD') and c.archived_at is null and l.notify_enabled and l.telegram_id is not null and l.revoked_at is null and l.expires_at>p_now
 and extract(isodow from d.dt)=1
 and not exists(select 1 from public.offline_notification_pilot p where p.link_id=l.id and p.kind='weekly_weight' and p.status in ('sent','claimed') and p.due_at=(d.dt+v.send_time) at time zone 'Asia/Irkutsk')
), weight_rows as (
 select lid,tid,'weekly_weight'::text kind,due,null::timestamptz starts,case when weight_due and checkin_due then 'weekly_both' when checkin_due and followup then 'weekly_checkin_missing' when checkin_due then 'weekly_checkin' else 'weekly_weight' end reason,tone
 from weekly_pending where weight_due or checkin_due
), all_rows as (select * from schedule_rows union all select * from recovery_rows union all select * from inactivity_rows union all select * from weight_rows)
select lid,tid,kind,due,due+interval '30 minutes',starts,reason,tone from all_rows
where due<=p_now and due>p_now-interval '30 minutes' and (due at time zone 'Asia/Irkutsk')::time>=time '07:00' and (due at time zone 'Asia/Irkutsk')::time<time '22:00' and (p_now at time zone 'Asia/Irkutsk')::time<time '22:00'
$function$
;
