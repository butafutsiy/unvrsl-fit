-- Morning notices at 09:00; Monday follow-up at 21:00 (Irkutsk).
CREATE OR REPLACE FUNCTION public.offline_notification_due_v705(p_now timestamp with time zone)
 RETURNS TABLE(link_id uuid, telegram_id bigint, kind text, due_at timestamp with time zone, expires_at timestamp with time zone, session_start timestamp with time zone, reason text, tone text)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with cfg as (
 select r.*,l.id lid,l.telegram_id tid,l.notification_preferences prefs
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
 ('before'::text,case when o.morning_enabled and public.unvrsl_offline_pref_v726(o.prefs,'morning') and not (o.before_minutes is not null and public.unvrsl_offline_pref_v726(o.prefs,'before') and (o.starts at time zone 'Asia/Irkutsk')::time>time '11:30' and (o.starts at time zone 'Asia/Irkutsk')::time<time '12:30') then (((o.starts at time zone 'Asia/Irkutsk')::date+time '09:00') at time zone 'Asia/Irkutsk') end,'morning'::text,3),
 ('before',case when o.before_minutes is not null and public.unvrsl_offline_pref_v726(o.prefs,'before') then o.starts-interval '3 hours' end,'before_180',2),
 ('after',case when public.unvrsl_offline_pref_v726(o.prefs,'after') then o.starts+make_interval(mins=>o.duration_minutes+o.after_minutes) end,null::text,1)
 ) v(kind,due,reason,priority)
 where v.due is not null and (v.kind<>'before' or (v.due<o.starts and not exists(select 1 from public.offline_session_events e where e.trainer_id=o.trainer_id and e.offline_client_id=o.offline_client_id and e.event_type='completed' and e.session_date=(o.starts at time zone 'Asia/Irkutsk')::date and e.scheduled_time=(o.starts at time zone 'Asia/Irkutsk')::time)))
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

create or replace function public.unvrsl_enqueue_site_notices_v718(p_now timestamptz default now()) returns void language plpgsql security invoker set search_path='' as $$
declare d date:=(p_now at time zone 'Asia/Irkutsk')::date; tm time:=(p_now at time zone 'Asia/Irkutsk')::time; monday date:=d-(extract(isodow from d)::int-1);
begin
 -- Work messages never use the client joke library.
 if tm>=time '09:00' and tm<time '09:30' then
  with slots as (
   select s.trainer_id,c.display_name,s.start_time as starts
   from public.offline_weekly_slots s join public.offline_clients c on c.id=s.offline_client_id and c.trainer_id=s.trainer_id and c.archived_at is null
   where s.is_active and s.weekday=extract(isodow from d) and not exists(select 1 from public.offline_schedule_exceptions e where e.trainer_id=s.trainer_id and e.schedule_slot_id=s.id and e.original_date=d)
   union all
   select s.trainer_id,c.display_name,e.new_time
   from public.offline_schedule_exceptions e join public.offline_weekly_slots s on s.id=e.schedule_slot_id and s.trainer_id=e.trainer_id and s.is_active
   join public.offline_clients c on c.id=s.offline_client_id and c.trainer_id=s.trainer_id and c.archived_at is null
   where e.exception_type='move' and e.new_date=d
  ), offline_summary as (
   select trainer_id,string_agg(to_char(starts,'HH24:MI')||' · '||regexp_replace(display_name,'[[:cntrl:]]',' ','g'),chr(10) order by starts,display_name) as lines from slots group by trainer_id
  ), online_summary as (
   select t.trainer_id,string_agg(coalesce(nullif(regexp_replace(p.display_name,'[[:cntrl:]]',' ','g'),''),'Клиент'),', ' order by p.display_name) as lines
   from public.trainer_clients t join public.profiles p on p.id=t.client_id
   where t.status='active' and t.archived_at is null and public.unvrsl_calendar_plan_v718(t.client_id,d) group by t.trainer_id
  )
  insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,local_date,expires_at)
  select p.id,'coach:morning:'||d,'coach_morning','Расписание на сегодня',
   'Расписание на '||to_char(d,'DD.MM.YYYY')||':'||chr(10)||coalesce(o.lines,'Нет офлайн-занятий в расписании.')||case when n.lines is not null then chr(10)||chr(10)||'Онлайн-клиенты с тренировкой по плану: '||n.lines||'. Время не указано.' else '' end,
   d,p_now+interval '12 hours'
  from public.profiles p left join offline_summary o on o.trainer_id=p.id left join online_summary n on n.trainer_id=p.id
  where p.role='trainer' and (o.lines is not null or n.lines is not null)
  on conflict(recipient,event_key) do nothing;
  insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,copy_event,copy_ready,local_date,expires_at)
  select s.user_id,'client:morning:'||d,'client_morning','Тренировка сегодня','Сегодня запланирована тренировка.','morning',false,d,p_now+interval '12 hours'
  from public.user_app_state s left join public.unvrsl_telegram_links l on l.user_id=s.user_id
  where coalesce(l.notify_morning,l.smart_inactivity_enabled,true) and public.unvrsl_calendar_plan_v718(s.user_id,d) and not public.unvrsl_day_completed_v718(s.user_id,d)
   and (l.smart_inactivity_paused_until is null or l.smart_inactivity_paused_until<d)
  on conflict(recipient,event_key) do nothing;
 end if;
 if tm>=time '22:00' and tm<time '22:30' then
  with clients as (
   select t.trainer_id,t.client_id,coalesce(nullif(regexp_replace(p.display_name,'[[:cntrl:]]',' ','g'),''),'Клиент') name,
    public.unvrsl_calendar_plan_v718(t.client_id,d) planned,public.unvrsl_day_completed_v718(t.client_id,d) completed
   from public.trainer_clients t join public.profiles p on p.id=t.client_id where t.status='active' and t.archived_at is null
  ), summary as (
   select trainer_id,count(*) filter(where planned) planned,count(*) filter(where planned and completed) completed,count(*) filter(where planned and not completed) missing,
   count(*) filter(where completed) total_completed,string_agg(name,', ' order by name) filter(where completed) completed_names,string_agg(name,', ' order by name) filter(where planned and not completed) missing_names
   from clients group by trainer_id
  )
  insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,local_date,expires_at)
  select s.trainer_id,'coach:evening:'||d,'coach_evening','Итоги онлайн-клиентов',
   'Итоги за '||to_char(d,'DD.MM.YYYY')||'.'||chr(10)||'Запланировано клиентов: '||s.planned||'.'||chr(10)||'Есть запись о завершённой тренировке из запланированных: '||s.completed||'.'||chr(10)||'Нет подтверждения завершения: '||s.missing||case when s.missing_names is not null then ' ('||s.missing_names||').' else '.' end||chr(10)||'Всего клиентов с завершённой тренировкой за день: '||s.total_completed||case when s.completed_names is not null then ' ('||s.completed_names||').' else '.' end,
   d,p_now+interval '24 hours' from summary s join public.profiles p on p.id=s.trainer_id and p.role='trainer'
  on conflict(recipient,event_key) do nothing;
 end if;
 -- Monday check-in/weight, Thursday follow-up only for a still missing check-in.
 if extract(isodow from d)=1 and ((tm>=time '09:00' and tm<time '09:30') or (tm>=time '21:00' and tm<time '21:30')) then
  with due as (
   select s.user_id,coalesce(l.notify_weekly_checkin,l.smart_inactivity_enabled,true) and not exists(select 1 from public.checkins c where c.user_id=s.user_id and c.checkin_date between monday and d) checkin_due,
   tm<time '12:00' and coalesce(l.notify_weight,l.smart_inactivity_enabled,true) and not exists(select 1 from public.bodyweights b where b.user_id=s.user_id and b.measure_date between monday and d and b.weight_kg>0) and not exists(select 1 from public.checkins c where c.user_id=s.user_id and c.checkin_date between monday and d and c.weight_kg>0) weight_due
   from public.user_app_state s left join public.unvrsl_telegram_links l on l.user_id=s.user_id
   where s.updated_at>=p_now-interval '45 days' and (l.smart_inactivity_paused_until is null or l.smart_inactivity_paused_until<d)
  )
  insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,copy_event,copy_ready,local_date,expires_at)
  select user_id,'client:weekly:'||d||case when tm>=time '21:00' then ':evening' else '' end,'client_weekly',
   case when checkin_due and weight_due then 'Чек-ин и вес' when checkin_due then 'Еженедельный чек-ин' else 'Запись веса' end,
   case when checkin_due and weight_due then 'Заполни чек-ин и, если удобно, запиши вес.' when checkin_due then 'Еженедельный чек-ин пока не заполнен.' else 'Можно записать вес, если это входит в твой план.' end,
   case when checkin_due and weight_due then 'weekly_combined' when checkin_due and tm>=time '21:00' then 'weekly_checkin_missing' when checkin_due then 'weekly_checkin' else 'weight' end,
   false,d,p_now+case when tm>=time '21:00' then interval '30 minutes' else interval '12 hours' end from due where checkin_due or weight_due on conflict(recipient,event_key) do nothing;
 end if;
 if tm>=time '09:00' and tm<time '09:30' then
  insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,copy_event,copy_ready,local_date,expires_at)
  select s.user_id,'client:recovery:'||d,'client_recovery','Восстановление','Сегодня удели время восстановлению.','recovery',false,d,p_now+interval '12 hours'
  from public.user_app_state s left join public.unvrsl_telegram_links l on l.user_id=s.user_id
  where coalesce(l.notify_recovery,true) and public.unvrsl_day_completed_v718(s.user_id,d-1) and not public.unvrsl_calendar_plan_v718(s.user_id,d) and not public.unvrsl_day_completed_v718(s.user_id,d)
   and (l.smart_inactivity_paused_until is null or l.smart_inactivity_paused_until<d)
  on conflict(recipient,event_key) do nothing;
 end if;
 -- Only online workout completion is a separate coach event. Reuse the
 -- established Telegram event key so the legacy completion outbox cannot duplicate it.
 insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,client_id,local_date,expires_at)
 select w.trainer_id,'workout:'||w.id,'coach_workout','Онлайн-тренировка завершена',
 coalesce(nullif(regexp_replace(p.display_name,'[[:cntrl:]]',' ','g'),''),'Клиент')||' · тренировка завершена.'||chr(10)||'Дата: '||to_char(w.workout_date,'DD.MM.YYYY')||'. Выполнено подходов: '||w.completed_sets||'.',
 w.user_id,w.workout_date,p_now+interval '48 hours'
 from public.workouts w join public.trainer_clients t on t.trainer_id=w.trainer_id and t.client_id=w.user_id and t.status='active' and t.archived_at is null
 join public.profiles p on p.id=w.user_id
 where w.trainer_id<>w.user_id and w.updated_at between p_now-interval '30 minutes' and p_now
 and w.completed_sets>0 and coalesce(w.payload->>'pendingCompletion','false')<>'true'
 and coalesce(w.payload->>'status','') not in ('cancelled','canceled','discarded')
 and (case when jsonb_typeof(w.payload->'ended')='number' then (w.payload->>'ended')::numeric>0 else w.payload->'ended'='true'::jsonb or w.payload->>'status'='completed' end)
 on conflict(recipient,event_key) do nothing;
 -- Site completion message. Telegram completion already has its established queue.
 insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,copy_event,copy_ready,local_date,expires_at,deliver_telegram)
 select w.user_id,'client:completion:'||w.id,'client_completion','Тренировка завершена','Тренировка завершена. Хорошего восстановления!','completion',false,w.workout_date,p_now+interval '48 hours',false
 from public.workouts w where w.updated_at between p_now-interval '30 minutes' and p_now and w.completed_sets>0 and public.unvrsl_day_completed_v718(w.user_id,w.workout_date)
 and coalesce(w.payload->>'pendingCompletion','false')<>'true'
 and coalesce(w.payload->>'status','') not in ('cancelled','canceled','discarded')
 and (case when jsonb_typeof(w.payload->'ended')='number' then (w.payload->>'ended')::numeric>0 else w.payload->'ended'='true'::jsonb or w.payload->>'status'='completed' end)
 on conflict(recipient,event_key) do nothing;
 insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,copy_event,copy_ready,local_date,expires_at)
 select m.user_id,'client:measurement:'||m.id,'client_measurement','Новые замеры','Замеры сохранены.','measurement',false,m.measure_date,p_now+interval '24 hours'
 from public.body_measurements m where m.created_at between p_now-interval '30 minutes' and p_now
 on conflict(recipient,event_key) do nothing;
 insert into public.unvrsl_telegram_outbox(recipient,event_key,kind)
 select n.recipient,n.event_key,'site_notice' from public.unvrsl_site_notices_v718 n join public.unvrsl_telegram_links l on l.user_id=n.recipient
 where n.deliver_telegram and n.expires_at>p_now and n.created_at>=p_now-interval '30 minutes' and l.notification_enabled
 and case when n.category='coach_morning' then coalesce(l.notify_coach_morning,l.notify_workouts) when n.category='coach_evening' then coalesce(l.notify_coach_evening,l.notify_workouts) when n.category='coach_workout' then l.notify_workouts when n.category='client_recovery' then l.notify_recovery when n.category='client_morning' then coalesce(l.notify_morning,l.smart_inactivity_enabled) when n.category='client_weekly' then (coalesce(l.notify_weekly_checkin,l.smart_inactivity_enabled) or coalesce(l.notify_weight,l.smart_inactivity_enabled)) when n.category='client_measurement' then coalesce(l.notify_weight,l.smart_inactivity_enabled) else false end
 on conflict(recipient,event_key) do nothing;
end $$;
revoke all on function public.unvrsl_enqueue_site_notices_v718(timestamptz) from public,anon,authenticated;
grant execute on function public.unvrsl_enqueue_site_notices_v718(timestamptz) to service_role;

