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
  where l.user_id is null and coalesce(l.notify_morning,l.smart_inactivity_enabled,true) and public.unvrsl_calendar_plan_v718(s.user_id,d) and not public.unvrsl_day_completed_v718(s.user_id,d)
   and (l.smart_inactivity_paused_until is null or l.smart_inactivity_paused_until<d)
  on conflict(recipient,event_key) do nothing;
 end if;
 -- A single local-date notice for calendar OR manually selected days.
 with local_settings as (
  select l.*, (p_now at time zone z.name)::date ld,(p_now at time zone z.name)::time lt
  from public.unvrsl_telegram_links l join pg_catalog.pg_timezone_names z on z.name=l.reminder_tz
  where l.notification_enabled and coalesce(l.notify_morning,l.smart_inactivity_enabled,true)
 ), due as (
  select * from local_settings l where l.lt>=l.reminder_time and l.lt<l.reminder_time+interval '30 minutes'
  and l.lt>=time '07:00' and l.lt<time '22:00' and l.reminder_time>=time '07:00' and l.reminder_time<time '22:00'
  and (l.smart_inactivity_paused_until is null or l.smart_inactivity_paused_until<l.ld)
  and (extract(isodow from l.ld)::smallint=any(l.reminder_days) or public.unvrsl_calendar_plan_v718(l.user_id,l.ld))
  and not public.unvrsl_day_completed_v718(l.user_id,l.ld)
 )
 insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,copy_event,copy_ready,local_date,expires_at)
 select user_id,'client:morning:'||ld,'client_morning','Тренировка сегодня','Сегодня день тренировки.','morning',false,ld,p_now+interval '30 minutes' from due
 on conflict(recipient,event_key) do nothing;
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
   select s.user_id,coalesce(l.notify_weekly_checkin,l.smart_inactivity_enabled,true) and exists(select 1 from public.trainer_clients t where t.client_id=s.user_id and t.status='active' and t.archived_at is null) and not exists(select 1 from public.checkins c where c.user_id=s.user_id and c.checkin_date between monday and d) checkin_due,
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
  where coalesce(l.notify_recovery,true) and not (extract(isodow from d)::smallint=any(coalesce(l.reminder_days,'{}'::smallint[]))) and public.unvrsl_day_completed_v718(s.user_id,d-1) and not public.unvrsl_calendar_plan_v718(s.user_id,d) and not public.unvrsl_day_completed_v718(s.user_id,d)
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

