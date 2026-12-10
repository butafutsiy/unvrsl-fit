-- Apply after notification-styles-and-offline-schedule-v718.sql.
-- All writes are server-only. Clients can see their own feed and mark it read.
create table if not exists public.unvrsl_site_notices_v718 (
 id uuid primary key default gen_random_uuid(),
 recipient uuid not null references auth.users(id) on delete cascade,
 event_key text not null,
 category text not null,
 title text not null,
 body text not null,
 copy_event text,
 copy_ready boolean not null default true,
 local_date date not null,
 client_id uuid,
 offline_client_id uuid,
 deliver_telegram boolean not null default true,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null,
 read_at timestamptz,
 unique(recipient,event_key)
);
alter table public.unvrsl_site_notices_v718 enable row level security;
revoke all on public.unvrsl_site_notices_v718 from public,anon,authenticated;
grant select on public.unvrsl_site_notices_v718 to authenticated;
grant update(read_at) on public.unvrsl_site_notices_v718 to authenticated;
grant select,insert,update,delete on public.unvrsl_site_notices_v718 to service_role;
drop policy if exists unvrsl_notice_read_own on public.unvrsl_site_notices_v718;
create policy unvrsl_notice_read_own on public.unvrsl_site_notices_v718 for select to authenticated using(recipient=(select auth.uid()));
drop policy if exists unvrsl_notice_mark_own on public.unvrsl_site_notices_v718;
create policy unvrsl_notice_mark_own on public.unvrsl_site_notices_v718 for update to authenticated using(recipient=(select auth.uid())) with check(recipient=(select auth.uid()));
create index if not exists unvrsl_notice_recipient_recent on public.unvrsl_site_notices_v718(recipient,created_at desc);
alter table public.unvrsl_telegram_outbox drop constraint if exists unvrsl_telegram_outbox_kind_check;
alter table public.unvrsl_telegram_outbox add constraint unvrsl_telegram_outbox_kind_check check(kind in ('assigned','updated','workout','reminder','inactivity','workout_self','recovery','site_notice'));

-- Explicit dated plans only. A manual removal overrides a dated program.
create or replace function public.unvrsl_calendar_plan_v718(p_user uuid,p_day date) returns boolean
language plpgsql stable security invoker set search_path='' as $$
declare s jsonb; e jsonb; role_name text; pr jsonb; w jsonb; d jsonb; manual boolean;
begin
 select state into s from public.user_app_state where user_id=p_user;
 select role into role_name from public.profiles where id=p_user;
 if s is not null and s->>'accountOwnerId' is distinct from p_user::text then s:=null; end if;
 e:=s->'calendarPlans'->p_day::text;
 manual:=e is not null;
 if manual and (e->>'removed'='true' or jsonb_typeof(e)<>'object') then return false; end if;
 if manual and e->>'kind'='builtin' then return coalesce(role_name='trainer',false) and coalesce(e->>'code','')<>'' and coalesce(e->>'week','') ~ '^[1-8]$'; end if;
 if jsonb_typeof(s->'programs')='array' then
  for pr in select value from jsonb_array_elements(s->'programs') loop
   if pr->>'archived'='true' then continue; end if;
   if role_name is distinct from 'trainer' and not (coalesce(pr->>'importedFromLink','false')='true' and coalesce(pr->>'cloudPlanId','')='') and not exists(
    select 1 from public.plan_assignments a join public.trainer_clients t on t.trainer_id=a.trainer_id and t.client_id=a.client_id and t.status='active' and t.archived_at is null
    where a.client_id=p_user and a.status='active' and a.plan_id::text=pr->>'cloudPlanId'
   ) then continue; end if;
   if manual then
    if e->>'kind'='program' and e->>'programId'=pr->>'id' and coalesce(e->>'weekIndex','') ~ '^[0-9]{1,3}$' and coalesce(e->>'dayIndex','') ~ '^[0-9]{1,3}$' and jsonb_typeof(pr->'weeks'->((e->>'weekIndex')::int)->'days'->((e->>'dayIndex')::int))='object' then return true; end if;
   elsif pr#>>'{cycleOptions,flexibleSchedule}'='true' and jsonb_typeof(pr->'weeks')='array' then
    for w in select value from jsonb_array_elements(pr->'weeks') loop
     if jsonb_typeof(w->'days')='array' then
      for d in select value from jsonb_array_elements(w->'days') loop
       if d->>'date'=p_day::text then return true; end if;
      end loop;
     end if;
    end loop;
   end if;
  end loop;
 end if;
 if manual then return false; end if;
 -- An active dated assignment is a fallback when its program has not yet been hydrated.
 return exists(
  select 1 from public.plan_assignments a join public.trainer_clients t on t.trainer_id=a.trainer_id and t.client_id=a.client_id and t.status='active' and t.archived_at is null
  cross join lateral jsonb_array_elements(case when jsonb_typeof(a.snapshot#>'{program,weeks}')='array' then a.snapshot#>'{program,weeks}' else '[]'::jsonb end) w
  cross join lateral jsonb_array_elements(case when jsonb_typeof(w.value->'days')='array' then w.value->'days' else '[]'::jsonb end) d
  where a.client_id=p_user and a.status='active' and a.snapshot#>>'{program,cycleOptions,flexibleSchedule}'='true' and d.value->>'date'=p_day::text
 );
end $$;
revoke all on function public.unvrsl_calendar_plan_v718(uuid,date) from public,anon,authenticated;
grant execute on function public.unvrsl_calendar_plan_v718(uuid,date) to service_role;
create or replace function public.unvrsl_day_completed_v718(p_user uuid,p_day date) returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.workouts w where w.user_id=p_user and w.workout_date=p_day and w.completed_sets>0
 and coalesce(w.payload->>'pendingCompletion','false')<>'true'
 and coalesce(w.payload->>'status','') not in ('cancelled','canceled','discarded')
 and (case when jsonb_typeof(w.payload->'ended')='number' then (w.payload->>'ended')::numeric>0 else w.payload->'ended'='true'::jsonb or w.payload->>'status'='completed' end))
$$;
revoke all on function public.unvrsl_day_completed_v718(uuid,date) from public,anon,authenticated;
grant execute on function public.unvrsl_day_completed_v718(uuid,date) to service_role;

create or replace function public.unvrsl_enqueue_site_notices_v718(p_now timestamptz default now()) returns void language plpgsql security invoker set search_path='' as $$
declare d date:=(p_now at time zone 'Asia/Irkutsk')::date; tm time:=(p_now at time zone 'Asia/Irkutsk')::time; monday date:=d-(extract(isodow from d)::int-1);
begin
 -- Work messages never use the client joke library.
 if tm>=time '07:00' and tm<time '07:30' then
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
  where public.unvrsl_calendar_plan_v718(s.user_id,d) and not public.unvrsl_day_completed_v718(s.user_id,d)
   and (l.smart_inactivity_paused_until is null or l.smart_inactivity_paused_until<d)
  on conflict(recipient,event_key) do nothing;
 end if;
 -- Trainer reminder: two hours before an actual, non-cancelled appointment.
 with slots as (
  select s.id,s.trainer_id,c.id client_id,c.display_name,s.start_time starts,d as session_date
  from public.offline_weekly_slots s join public.offline_clients c on c.id=s.offline_client_id and c.trainer_id=s.trainer_id and c.archived_at is null
  where s.is_active and s.weekday=extract(isodow from d) and not exists(select 1 from public.offline_schedule_exceptions e where e.trainer_id=s.trainer_id and e.schedule_slot_id=s.id and e.original_date=d)
  union all
  select s.id,s.trainer_id,c.id,c.display_name,e.new_time,d
  from public.offline_schedule_exceptions e join public.offline_weekly_slots s on s.id=e.schedule_slot_id and s.trainer_id=e.trainer_id and s.is_active
  join public.offline_clients c on c.id=s.offline_client_id and c.trainer_id=s.trainer_id and c.archived_at is null
  where e.exception_type='move' and e.new_date=d
 )
 insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,offline_client_id,local_date,expires_at)
 select s.trainer_id,'coach:upcoming:'||s.id||':'||s.session_date||':'||s.starts,'coach_upcoming','Предстоящее занятие',
 'Сегодня в '||to_char(s.starts,'HH24:MI')||' запланирована тренировка: '||regexp_replace(s.display_name,'[[:cntrl:]]',' ','g')||'.',s.client_id,d,p_now+interval '20 minutes'
 from slots s join public.profiles p on p.id=s.trainer_id and p.role='trainer'
 where (s.session_date+s.starts) at time zone 'Asia/Irkutsk' between p_now+interval '110 minutes' and p_now+interval '120 minutes'
 on conflict(recipient,event_key) do nothing;
 if tm>=time '22:00' and tm<time '22:30' then
  with clients as (
   select t.trainer_id,t.client_id,coalesce(nullif(regexp_replace(p.display_name,'[[:cntrl:]]',' ','g'),''),'Клиент') name,
    public.unvrsl_calendar_plan_v718(t.client_id,d) planned,public.unvrsl_day_completed_v718(t.client_id,d) completed
   from public.trainer_clients t join public.profiles p on p.id=t.client_id where t.status='active' and t.archived_at is null
  ), summary as (
   select trainer_id,count(*) filter(where planned) planned,count(*) filter(where planned and completed) completed,count(*) filter(where planned and not completed) missing,
   count(*) filter(where completed) total_completed,string_agg(name,', ' order by name) filter(where planned and not completed) missing_names
   from clients group by trainer_id
  )
  insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,local_date,expires_at)
  select s.trainer_id,'coach:evening:'||d,'coach_evening','Итоги онлайн-клиентов',
   'Итоги за '||to_char(d,'DD.MM.YYYY')||'.'||chr(10)||'Запланировано клиентов: '||s.planned||'.'||chr(10)||'Есть запись о завершённой тренировке из запланированных: '||s.completed||'.'||chr(10)||'Нет подтверждения завершения: '||s.missing||case when s.missing_names is not null then ' ('||s.missing_names||').' else '.' end||chr(10)||'Всего клиентов с завершённой тренировкой за день: '||s.total_completed||'.',
   d,p_now+interval '24 hours' from summary s join public.profiles p on p.id=s.trainer_id and p.role='trainer'
  on conflict(recipient,event_key) do nothing;
 end if;
 -- Monday check-in/weight, Thursday follow-up only for a still missing check-in.
 if tm>=time '09:00' and tm<time '09:30' and extract(isodow from d) in (1,4) then
  with due as (
   select s.user_id,not exists(select 1 from public.checkins c where c.user_id=s.user_id and c.checkin_date between monday and d) checkin_due,
   extract(isodow from d)=1 and not exists(select 1 from public.bodyweights b where b.user_id=s.user_id and b.measure_date between monday and d and b.weight_kg>0) and not exists(select 1 from public.checkins c where c.user_id=s.user_id and c.checkin_date between monday and d and c.weight_kg>0) weight_due
   from public.user_app_state s left join public.unvrsl_telegram_links l on l.user_id=s.user_id
   where s.updated_at>=p_now-interval '45 days' and (l.smart_inactivity_paused_until is null or l.smart_inactivity_paused_until<d)
  )
  insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,copy_event,copy_ready,local_date,expires_at)
  select user_id,'client:weekly:'||d,'client_weekly',
   case when checkin_due and weight_due then 'Чек-ин и вес' when checkin_due then 'Еженедельный чек-ин' else 'Запись веса' end,
   case when checkin_due and weight_due then 'Заполни чек-ин и, если удобно, запиши вес.' when checkin_due then 'Еженедельный чек-ин пока не заполнен.' else 'Можно записать вес, если это входит в твой план.' end,
   case when checkin_due and weight_due then 'weekly_combined' when checkin_due and extract(isodow from d)=4 then 'weekly_checkin_missing' when checkin_due then 'weekly_checkin' else 'weight' end,
   false,d,p_now+interval '12 hours' from due where checkin_due or weight_due on conflict(recipient,event_key) do nothing;
 end if;
 if tm>=time '09:00' and tm<time '09:30' then
  insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,copy_event,copy_ready,local_date,expires_at)
  select s.user_id,'client:recovery:'||d,'client_recovery','Восстановление','Сегодня удели время восстановлению.','recovery',false,d,p_now+interval '12 hours'
  from public.user_app_state s left join public.unvrsl_telegram_links l on l.user_id=s.user_id
  where public.unvrsl_day_completed_v718(s.user_id,d-1) and not public.unvrsl_calendar_plan_v718(s.user_id,d) and not public.unvrsl_day_completed_v718(s.user_id,d)
   and (l.smart_inactivity_paused_until is null or l.smart_inactivity_paused_until<d)
  on conflict(recipient,event_key) do nothing;
 end if;
 -- Recently created, authorized events. No historical notification flood.
 with online_events as (
  select c.user_id,'checkin:'||c.id as event_key,'coach_checkin' category,'Заполнен еженедельный чек-ин' title from public.checkins c where c.created_at between p_now-interval '30 minutes' and p_now
  union all select m.user_id,'measurement:'||m.id,'coach_measurement','Добавлены замеры тела' from public.body_measurements m where m.created_at between p_now-interval '30 minutes' and p_now
  union all select b.user_id,'weight:'||b.user_id||':'||b.measure_date,'coach_weight','Обновлены данные о весе' from public.bodyweights b where b.created_at between p_now-interval '30 minutes' and p_now
 ), offline_events as (
  select f.trainer_id,f.offline_client_id,'feedback:'||f.id as event_key,case when f.kind='weekly' then 'coach_checkin' else 'coach_feedback' end category,case when f.kind='weekly' then 'Заполнен еженедельный чек-ин' when f.kind='session' then 'Добавлена обратная связь о тренировке' when f.kind='reschedule' then 'Получен запрос на перенос' else 'Получен вопрос клиента' end title from public.unvrsl_client_feedback f where f.offline_client_id is not null and f.created_at between p_now-interval '30 minutes' and p_now
  union all select m.trainer_id,m.offline_client_id,'offline-measurement:'||m.id,'coach_measurement','Клиент обновил данные о весе или замерах' from public.offline_client_measurements m where m.entry_source='client' and m.created_at between p_now-interval '30 minutes' and p_now
  union all select s.trainer_id,s.offline_client_id,'offline-strength:'||s.id,'coach_strength','Клиент добавил силовой результат' from public.offline_client_strengths s where s.entry_source='client' and s.created_at between p_now-interval '30 minutes' and p_now
 ), events as (
  select t.trainer_id recipient,e.event_key,e.category,e.title,e.title||': '||coalesce(nullif(regexp_replace(p.display_name,'[[:cntrl:]]',' ','g'),''),'Клиент')||'.' body,e.user_id client_id,null::uuid offline_client_id
  from online_events e join public.trainer_clients t on t.client_id=e.user_id and t.status='active' and t.archived_at is null join public.profiles p on p.id=e.user_id
  union all
  select e.trainer_id,e.event_key,e.category,e.title,e.title||': '||regexp_replace(c.display_name,'[[:cntrl:]]',' ','g')||'.',null::uuid,e.offline_client_id from offline_events e join public.offline_clients c on c.id=e.offline_client_id and c.trainer_id=e.trainer_id and c.archived_at is null
 )
 insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,client_id,offline_client_id,local_date,expires_at)
 select e.recipient,'coach:event:'||e.event_key,e.category,e.title,e.body,e.client_id,e.offline_client_id,d,p_now+interval '48 hours'
 from events e join public.profiles p on p.id=e.recipient and p.role='trainer' on conflict(recipient,event_key) do nothing;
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
 and case when n.category like 'coach_%' then l.notify_workouts when n.category='client_recovery' then l.notify_recovery and l.smart_inactivity_enabled else l.smart_inactivity_enabled end
 on conflict(recipient,event_key) do nothing;
end $$;
revoke all on function public.unvrsl_enqueue_site_notices_v718(timestamptz) from public,anon,authenticated;
grant execute on function public.unvrsl_enqueue_site_notices_v718(timestamptz) to service_role;
