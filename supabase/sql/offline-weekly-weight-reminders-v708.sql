alter table public.offline_notification_rules add column if not exists weight_reminder_enabled boolean not null default true;
alter table public.offline_notification_rules add column if not exists weight_reminder_time time not null default '09:00';
alter table public.offline_notification_pilot drop constraint offline_notification_pilot_kind_check;
alter table public.offline_notification_pilot add constraint offline_notification_pilot_kind_check check(kind in ('before','after','inactivity','weekly_weight'));
alter table public.offline_notification_pilot drop constraint offline_notification_pilot_check1;
alter table public.offline_notification_pilot add constraint offline_notification_pilot_check1 check((kind in ('inactivity','weekly_weight') and session_start is null) or (kind in ('before','after') and session_start is not null));
CREATE OR REPLACE FUNCTION public.offline_notification_due_v705(p_now timestamp with time zone)
 RETURNS TABLE(link_id uuid, telegram_id bigint, kind text, due_at timestamp with time zone, expires_at timestamp with time zone, session_start timestamp with time zone, reason text, tone text)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with cfg as (
 select r.*,l.id lid,l.telegram_id tid
 from public.offline_notification_rules r join public.offline_clients c on c.id=r.offline_client_id and c.trainer_id=r.trainer_id
 join public.offline_progress_view_links l on l.offline_client_id=c.id and l.trainer_id=c.trainer_id
 where r.enabled and c.archived_at is null and l.notify_enabled and l.telegram_id is not null and l.revoked_at is null and l.expires_at>p_now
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
 select o.lid,o.tid,v.kind,v.due,o.starts,null::text reason,o.tone
 from occ o cross join lateral (values('before'::text,o.starts-make_interval(mins=>o.before_minutes)),('after'::text,o.starts+make_interval(mins=>o.duration_minutes+o.after_minutes))) v(kind,due)
 where v.due is not null and (v.kind<>'before' or not exists(select 1 from public.offline_session_events e where e.trainer_id=o.trainer_id and e.offline_client_id=o.offline_client_id and e.event_type='completed' and e.session_date=(o.starts at time zone 'Asia/Irkutsk')::date and e.scheduled_time=(o.starts at time zone 'Asia/Irkutsk')::time))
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
 where v.gap_days is not null
 and (p_now at time zone 'Asia/Irkutsk')::date >= (v.anchor at time zone 'Asia/Irkutsk')::date+v.gap_days
 and not exists(select 1 from public.offline_notification_pilot p where p.link_id=a.lid and p.kind='inactivity' and p.source='schedule' and p.status='sent' and p.due_at>=v.anchor and p.reason in (v.reason,'both'))
 group by a.lid,a.tid,a.inactivity_time,a.tone
), weight_rows as (
 select l.id lid,l.telegram_id tid,'weekly_weight'::text kind,(d.dt+coalesce(r.weight_reminder_time,time '09:00')) at time zone 'Asia/Irkutsk' due,null::timestamptz starts,null::text reason,coalesce(r.tone,'humor') tone
 from public.offline_progress_view_links l
 join public.offline_clients c on c.id=l.offline_client_id and c.trainer_id=l.trainer_id
 left join public.offline_notification_rules r on r.offline_client_id=c.id and r.trainer_id=c.trainer_id
 cross join lateral (select (p_now at time zone 'Asia/Irkutsk')::date dt) d
 where c.archived_at is null and l.notify_enabled and l.telegram_id is not null and l.revoked_at is null and l.expires_at>p_now
 and coalesce(r.weight_reminder_enabled,true) and extract(isodow from d.dt)=1
 and not exists(select 1 from public.offline_client_measurements m where m.trainer_id=c.trainer_id and m.offline_client_id=c.id and m.measure_date=d.dt and m.weight_kg>0)
 and not exists(select 1 from public.offline_notification_pilot p where p.link_id=l.id and p.kind='weekly_weight' and p.status='sent' and (p.due_at at time zone 'Asia/Irkutsk')::date=d.dt)
), all_rows as (select * from schedule_rows union all select * from inactivity_rows union all select * from weight_rows)
select lid,tid,kind,due,due+interval '30 minutes',starts,reason,tone from all_rows
where due<=p_now and due>p_now-interval '30 minutes'
$function$
;
CREATE OR REPLACE FUNCTION public.save_offline_notification_rules_v705(p_client_id uuid, p_schedule jsonb, p_settings jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare u uuid := (select auth.uid());
begin
 if u is null or not exists(select 1 from public.offline_clients c where c.id=p_client_id and c.trainer_id=u and c.archived_at is null) then raise exception 'Клиент недоступен'; end if;
 if p_schedule is not null then perform public.replace_offline_client_schedule_v390(p_client_id,p_schedule); end if;
 insert into public.offline_notification_rules as r(offline_client_id,trainer_id,enabled,before_minutes,duration_minutes,after_minutes,inactivity_days,records_days,inactivity_time,tone,weight_reminder_enabled,weight_reminder_time)
 values(p_client_id,u,coalesce((p_settings->>'enabled')::boolean,false),(p_settings->>'before_minutes')::integer,coalesce((p_settings->>'duration_minutes')::integer,60),(p_settings->>'after_minutes')::integer,(p_settings->>'inactivity_days')::integer,(p_settings->>'records_days')::integer,coalesce((p_settings->>'inactivity_time')::time,'18:00'),coalesce(p_settings->>'tone','humor'),coalesce((p_settings->>'weight_reminder_enabled')::boolean,true),coalesce((p_settings->>'weight_reminder_time')::time,'09:00'))
 on conflict(offline_client_id) do update set enabled=excluded.enabled,before_minutes=excluded.before_minutes,duration_minutes=excluded.duration_minutes,after_minutes=excluded.after_minutes,inactivity_days=excluded.inactivity_days,records_days=excluded.records_days,inactivity_time=excluded.inactivity_time,tone=excluded.tone,weight_reminder_enabled=case when p_settings ? 'weight_reminder_enabled' then excluded.weight_reminder_enabled else r.weight_reminder_enabled end,weight_reminder_time=case when p_settings ? 'weight_reminder_time' then excluded.weight_reminder_time else r.weight_reminder_time end,active_since=case when excluded.enabled and not r.enabled then now() else r.active_since end,updated_at=now();
end $function$
;