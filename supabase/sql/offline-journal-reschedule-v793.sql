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
), occ as (
 select r.*,(s.session_date+s.scheduled_time) at time zone 'Asia/Irkutsk' as starts,s.session_status,s.schedule_origin
 from cfg r cross join lateral public.offline_effective_schedule_v787(r.trainer_id,r.offline_client_id,(p_now at time zone 'Asia/Irkutsk')::date-1,(p_now at time zone 'Asia/Irkutsk')::date+2) s
), schedule_rows as (

 select distinct on (o.lid,v.kind,v.due) o.lid,o.tid,v.kind,v.due,o.starts,v.reason,o.tone
 from occ o cross join lateral (values
 ('before'::text,case when o.morning_enabled and public.unvrsl_offline_pref_v726(o.prefs,'morning') and not (o.before_minutes is not null and public.unvrsl_offline_pref_v726(o.prefs,'before') and ((o.starts-interval '3 hours') at time zone 'Asia/Irkutsk')::date=(o.starts at time zone 'Asia/Irkutsk')::date and ((o.starts-interval '3 hours') at time zone 'Asia/Irkutsk')::time>=time '07:00' and ((o.starts-interval '3 hours') at time zone 'Asia/Irkutsk')::time<time '22:00' and abs(extract(epoch from (((o.starts-interval '3 hours') at time zone 'Asia/Irkutsk')::time-o.effective_morning)))<1800) then (((o.starts at time zone 'Asia/Irkutsk')::date+o.effective_morning) at time zone 'Asia/Irkutsk') end,'morning'::text,3),
 ('before',case when o.before_minutes is not null and public.unvrsl_offline_pref_v726(o.prefs,'before') then o.starts-interval '3 hours' end,'before_180',2),
 ('after',case when public.unvrsl_offline_pref_v726(o.prefs,'after') then o.starts+make_interval(mins=>o.duration_minutes+o.after_minutes) end,null::text,1)
 ) v(kind,due,reason,priority)
 where v.due is not null
 and (v.reason is distinct from 'morning' or not exists(select 1 from public.offline_notification_pilot p where p.link_id=o.lid and p.reason='morning' and p.kind='before' and p.status in ('claimed','sent') and p.due_at>=((o.starts at time zone 'Asia/Irkutsk')::date::timestamp at time zone 'Asia/Irkutsk') and p.due_at<(((o.starts at time zone 'Asia/Irkutsk')::date+1)::timestamp at time zone 'Asia/Irkutsk')))
 and (v.kind<>'before' or (o.session_status='planned' and v.due<o.starts and not exists(select 1 from public.offline_session_events e where e.trainer_id=o.trainer_id and e.offline_client_id=o.offline_client_id and e.event_type='completed' and e.session_date=(o.starts at time zone 'Asia/Irkutsk')::date and e.scheduled_time=(o.starts at time zone 'Asia/Irkutsk')::time)))
 order by o.lid,v.kind,v.due,v.priority,o.starts
), recovery_rows as (
 select r.lid,r.tid,'recovery'::text kind,((p_now at time zone 'Asia/Irkutsk')::date+time '09:00') at time zone 'Asia/Irkutsk' due,null::timestamptz starts,'recovery'::text reason,r.tone
 from cfg r
 where r.recovery_enabled and public.unvrsl_offline_pref_v726(r.prefs,'recovery')
 and (exists(select 1 from occ o where o.lid=r.lid and o.session_status='done' and (o.starts at time zone 'Asia/Irkutsk')::date=(p_now at time zone 'Asia/Irkutsk')::date-1) or exists(select 1 from public.offline_session_events e where e.trainer_id=r.trainer_id and e.offline_client_id=r.offline_client_id and e.event_type='completed' and e.session_date=(p_now at time zone 'Asia/Irkutsk')::date-1))
 and not exists(select 1 from occ o where o.lid=r.lid and (o.starts at time zone 'Asia/Irkutsk')::date=(p_now at time zone 'Asia/Irkutsk')::date)
 and not exists(select 1 from public.offline_session_events e where e.trainer_id=r.trainer_id and e.offline_client_id=r.offline_client_id and e.event_type='completed' and e.session_date=(p_now at time zone 'Asia/Irkutsk')::date)
), last_activity as (
 select r.*,
 greatest(r.active_since,(select max(e.occurred_at) from public.offline_session_events e where e.trainer_id=r.trainer_id and e.offline_client_id=r.offline_client_id and e.event_type='completed' and e.occurred_at<=p_now),(select max((s.session_date+s.scheduled_time) at time zone 'Asia/Irkutsk') from public.offline_effective_schedule_v787(r.trainer_id,r.offline_client_id,(p_now at time zone 'Asia/Irkutsk')::date-60,(p_now at time zone 'Asia/Irkutsk')::date) s where s.schedule_origin='journal' and s.session_status='done' and ((s.session_date+s.scheduled_time) at time zone 'Asia/Irkutsk')<=p_now)) last_training,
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
select lid,tid,kind,due,case when late_journal_before then starts when late_journal_morning then due+interval '3 hours' else due+interval '30 minutes' end,starts,reason,tone
from (select a.*,
 (a.reason='morning' and exists(select 1 from occ o where o.lid=a.lid and o.starts=a.starts and o.schedule_origin='journal' and o.session_status='planned') and p_now<a.starts-interval '3 hours 30 minutes') late_journal_morning,
 (a.reason='before_180' and (a.due at time zone 'Asia/Irkutsk')::date=(p_now at time zone 'Asia/Irkutsk')::date and p_now<a.starts and exists(select 1 from occ o where o.lid=a.lid and o.starts=a.starts and o.schedule_origin='journal' and o.session_status='planned')) late_journal_before
 from all_rows a) q
where due<=p_now and (due>p_now-case when late_journal_morning then interval '3 hours' else interval '30 minutes' end or late_journal_before)
 and (due at time zone 'Asia/Irkutsk')::time>=time '07:00' and (due at time zone 'Asia/Irkutsk')::time<time '22:00' and (p_now at time zone 'Asia/Irkutsk')::time<time '22:00'
$function$
;

create or replace function public.offline_notification_prepare_v793(p_now timestamptz)
returns table(link_id uuid,telegram_id bigint,kind text,due_at timestamptz,expires_at timestamptz,session_start timestamptz,reason text,tone text)
language sql volatile security invoker set search_path to ''
as $prepare$
with candidates as materialized (select * from public.offline_notification_due_v705(p_now)),
queued as (
 insert into public.offline_notification_pilot as p(link_id,telegram_id,kind,due_at,expires_at,session_start,reason,source,status)
 select c.link_id,c.telegram_id,c.kind,c.due_at,c.expires_at,c.session_start,c.reason,'schedule','pending' from candidates c
 on conflict (link_id,kind,due_at) do update set
 telegram_id=excluded.telegram_id,expires_at=excluded.expires_at,session_start=excluded.session_start,reason=excluded.reason,source='schedule',status='pending',finished_at=null
 where p.status in ('pending','skipped')
 and (p.status='skipped' or (p.telegram_id,p.expires_at,p.session_start,p.reason,p.source) is distinct from (excluded.telegram_id,excluded.expires_at,excluded.session_start,excluded.reason,excluded.source))
 returning p.id
)
select c.link_id,c.telegram_id,c.kind,c.due_at,c.expires_at,c.session_start,c.reason,c.tone from candidates c
$prepare$;
revoke all on function public.offline_notification_prepare_v793(timestamptz) from public,anon,authenticated;
grant execute on function public.offline_notification_prepare_v793(timestamptz) to service_role;

CREATE OR REPLACE FUNCTION public.offline_journal_action_v786(p_revision integer, p_event jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  owner_id uuid := auth.uid();
  saved public.offline_journal_state_v786;
  body jsonb;
  evt text := p_event->>'type';
  cid text := p_event->>'clientId';
  eid text := p_event->>'id';
  sid text := p_event->>'sessionId';
  status_new text := p_event->>'status';
  idx_c int;
  idx_s int;
  client_row jsonb;
  session_row jsonb;
  entry_row jsonb;
  event_day date;
  current_day date := (now() at time zone 'Asia/Irkutsk')::date;
  seed_week date;
  clock_label text := p_event->>'time';
  payment integer;
  quantity integer;
  full_price integer;
  debt_now integer;
  balance_next integer;
  change_fingerprint text;
  previous_slot text;
  profile_id uuid;
  profile_name text;
  added_cents bigint := 0;
  received_cents bigint := 0;
begin
  if owner_id is null or jsonb_typeof(p_event) is distinct from 'object' or length(p_event::text)>8192 then
    raise exception using errcode='42501',message='Журнал недоступен';
  end if;
  select s.* into saved from public.offline_journal_state_v786 s where s.trainer_id=owner_id for update;
  if not found then raise exception using errcode='42501',message='Журнал недоступен'; end if;
  body := saved.payload;
  seed_week := (body->>'weekStart')::date;
  -- A profile is a personal progress cabinet, not a second membership or payment.
  if evt='profile' then
    select (x.i-1)::int,x.val into idx_c,client_row from jsonb_array_elements(body->'clients') with ordinality x(val,i) where x.val->>'id'=cid;
    if not found then raise exception 'Клиент не найден'; end if;
    if exists(select 1 from public.offline_clients o where o.id::text=client_row->>'profileId' and o.trainer_id=owner_id and o.archived_at is null) then
      return to_jsonb(saved);
    end if;
    if saved.revision is distinct from p_revision then
      raise exception using errcode='40001',message='Журнал изменился. Обнови данные и повтори.';
    end if;
    if nullif(p_event->>'profileId','') is not null then
      select o.id into profile_id from public.offline_clients o where o.id::text=p_event->>'profileId' and o.trainer_id=owner_id and o.archived_at is null for update;
      if not found then raise exception 'Профиль недоступен'; end if;
      if exists(select 1 from jsonb_array_elements(body->'clients') x where x->>'id'<>cid and x->>'profileId'=profile_id::text) then
        raise exception 'Профиль уже связан с другим клиентом журнала';
      end if;
    else
      profile_name := left(btrim(coalesce(nullif(p_event->>'displayName',''),client_row->>'name')),120);
      if profile_name is null or profile_name='' then raise exception 'Введи имя клиента'; end if;
      if exists(select 1 from public.offline_clients o where o.trainer_id=owner_id and o.archived_at is null and lower(btrim(o.display_name))=lower(profile_name)) then
        raise exception 'Профиль с таким именем уже есть. Выбери его для привязки.';
      end if;
      insert into public.offline_clients(trainer_id,display_name,sex,sessions_remaining)
      values(owner_id,profile_name,'other',greatest(0,coalesce((client_row->>'balance')::integer,0))) returning id into profile_id;
    end if;
    -- Enable only the schedule defaults for a new personal cabinet. Telegram still requires client consent.
    insert into public.offline_notification_rules(offline_client_id,trainer_id,enabled,before_minutes,duration_minutes,after_minutes,weight_reminder_enabled,weekly_checkin_enabled,recovery_enabled,records_enabled)
    values(profile_id,owner_id,true,180,60,15,false,false,false,false)
    on conflict(offline_client_id) do nothing;
    client_row := client_row||jsonb_build_object('profileId',profile_id);
    body := jsonb_set(body,array['clients',idx_c::text],client_row);
    body := jsonb_set(body,'{history}',(body->'history')||jsonb_build_array(jsonb_build_object('id','profile:'||cid,'date',current_day,'title','Профиль связан с журналом','details',client_row->>'name'||' · без списания и оплаты')));
    update public.offline_journal_state_v786 s set payload=body,revision=s.revision+1,updated_at=now() where s.trainer_id=owner_id returning s.* into saved;
    return to_jsonb(saved);
  end if;

  if evt in ('payment','schedule','balance','reconcile','move','remove') and (eid is null or eid !~ '^[A-Za-z0-9_-]{8,100}$') then
    raise exception 'Неверный ключ операции';
  end if;
  if evt='attendance' then
    select (x.i-1)::int,x.val into idx_s,session_row
      from jsonb_array_elements(body->'sessions') with ordinality x(val,i) where x.val->>'id'=sid;
    if not found or status_new is null or status_new not in ('done','skip') then
      raise exception 'Неверная отметка занятия';
    end if;
    if session_row->>'status'=status_new then return to_jsonb(saved); end if;
    if session_row->>'status' is distinct from 'planned' or coalesce((session_row->>'locked')::boolean,false)
       or (session_row->>'date')::date>current_day then raise exception 'Эту запись изменить нельзя'; end if;
    cid := session_row->>'clientId';
    event_day := (session_row->>'date')::date;
  elsif evt in ('payment','schedule') then
    if coalesce(p_event->>'date','') !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' then raise exception 'Укажи дату'; end if;
    event_day := (p_event->>'date')::date;
    if evt='payment' then
      select val into entry_row from jsonb_array_elements(body->'payments') x(val) where val->>'id'=eid;
      if found then
        if entry_row->>'clientId'=cid and entry_row->>'date'=event_day::text
          and entry_row->>'amount'=p_event->>'amount'
          and entry_row->>'addedSessions'=p_event->>'addedSessions'
          and coalesce(entry_row->>'blockPrice','0')=coalesce(p_event->>'blockPrice','0') then return to_jsonb(saved); end if;
        raise exception 'Этот ключ оплаты уже использован';
      end if;
      if event_day<seed_week or event_day>current_day then raise exception 'Дата оплаты вне доступного периода'; end if;
    else
      if event_day<current_day or event_day>current_day+366 or coalesce(clock_label,'') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Проверь дату и время занятия'; end if;
      select val into entry_row from jsonb_array_elements(body->'sessions') x(val)
       where val->>'id'=eid or (val->>'status' is distinct from 'cancelled' and val->>'clientId'=cid and val->>'date'=event_day::text and val->>'time'=clock_label)
       limit 1;
      if found then
        if entry_row->>'clientId'=cid and entry_row->>'date'=event_day::text and entry_row->>'time'=clock_label then return to_jsonb(saved); end if;
        raise exception 'Этот ключ занятия уже использован';
      end if;
    end if;
  elsif evt in ('balance','reconcile') then
    event_day := current_day;
    if evt='balance' then
      if coalesce(p_event->>'delta','') not in ('-1','1') then raise exception 'Допустимо добавить или убрать одно занятие'; end if;
      change_fingerprint := p_event->>'delta';
    else
      if coalesce(p_event->>'balance','') !~ '^-?[0-9]{1,5}$' then raise exception 'Проверь остаток занятий'; end if;
      change_fingerprint := ((p_event->>'balance')::integer)::text;
    end if;
    select val into entry_row from jsonb_array_elements(body->'history') x(val)
      where val->>'id'=evt||':'||eid;
    if found then
      if entry_row->>'clientId'=cid and entry_row->>'change'=change_fingerprint then return to_jsonb(saved); end if;
      raise exception 'Этот ключ сверки уже использован';
    end if;
  elsif evt in ('move','remove') then
    if sid is null then raise exception 'Занятие не найдено'; end if;
    change_fingerprint := sid;
    if evt='move' then
      if coalesce(p_event->>'date','') !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' or
        coalesce(clock_label,'') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Проверь дату и время переноса'; end if;
      event_day := (p_event->>'date')::date;
      change_fingerprint := sid||':'||event_day::text||':'||clock_label;
    end if;
    select val into entry_row from jsonb_array_elements(body->'history') x(val)
      where val->>'id'=evt||':'||eid;
    if found then
      if entry_row->>'change'=change_fingerprint then return to_jsonb(saved); end if;
      raise exception 'Этот ключ изменения уже использован';
    end if;
    select (x.i-1)::int,x.val into idx_s,session_row
      from jsonb_array_elements(body->'sessions') with ordinality x(val,i) where x.val->>'id'=sid;
    if not found or session_row->>'status' is distinct from 'planned'
      or coalesce((session_row->>'locked')::boolean,false)
      or (session_row->>'date')::date<current_day then raise exception 'Можно менять только незакрытые занятия с сегодняшнего дня'; end if;
    cid := session_row->>'clientId';
    if evt='remove' then
      event_day := (session_row->>'date')::date;
    else
      if event_day<current_day or event_day>current_day+366 then raise exception 'Дата переноса недоступна'; end if;
      if session_row->>'date'=event_day::text and session_row->>'time'=clock_label then return to_jsonb(saved); end if;
      if exists(select 1 from jsonb_array_elements(body->'sessions') x(val)
        where val->>'id'<>sid and val->>'clientId'=cid and val->>'date'=event_day::text and val->>'time'=clock_label
        and val->>'status' is distinct from 'cancelled') then raise exception 'Клиент уже записан на это время'; end if;
    end if;
  else
    raise exception 'Неизвестная операция';
  end if;
  if saved.revision is distinct from p_revision then
    raise exception using errcode='40001',message='Журнал уже изменился. Обнови данные и проверь операцию';
  end if;
  select (x.i-1)::int,x.val into idx_c,client_row from jsonb_array_elements(body->'clients') with ordinality x(val,i) where x.val->>'id'=cid;
  if not found then raise exception 'Клиент не найден'; end if;

  if evt='attendance' then
    if status_new='done' and coalesce((client_row->>'paused')::boolean,false) then raise exception 'Клиент на паузе'; end if;
    if status_new='done' then
      added_cents := round((client_row->>'price')::numeric*100/greatest(1,(client_row->>'block')::integer));
      client_row := jsonb_set(client_row,'{balance}',to_jsonb((client_row->>'balance')::integer-1));
      body := jsonb_set(body,array['clients',idx_c::text],client_row);
    end if;
    session_row := session_row||jsonb_build_object('status',status_new,'recordedAt',now(),'accruedCents',added_cents);
    body := jsonb_set(body,array['sessions',idx_s::text],session_row);
    entry_row := jsonb_build_object('id','attendance:'||sid,'date',event_day,'title',case when status_new='done' then 'Занятие проведено' else 'Пропуск' end,
      'details',(client_row->>'name')||' · '||(session_row->>'time')||case when status_new='done' then ' · остаток '||(client_row->>'balance') else ' · без списания' end);
  elsif evt='schedule' then
    if coalesce((client_row->>'paused')::boolean,false) then raise exception 'Клиент на паузе'; end if;
    session_row := jsonb_build_object('id',eid,'clientId',cid,'date',event_day,'time',clock_label,'status','planned');
    body := jsonb_set(body,'{sessions}',(body->'sessions')||jsonb_build_array(session_row));
    entry_row := jsonb_build_object('id','schedule:'||eid,'date',event_day,'title','Добавлено занятие','details',(client_row->>'name')||' · '||clock_label);
  elsif evt in ('balance','reconcile') then
    if coalesce((client_row->>'paused')::boolean,false) then raise exception 'Клиент на паузе'; end if;
    balance_next := case when evt='balance' then (client_row->>'balance')::integer+change_fingerprint::integer else change_fingerprint::integer end;
    entry_row := jsonb_build_object('id',evt||':'||eid,'date',event_day,'clientId',cid,'change',change_fingerprint,
      'title',case when evt='reconcile' then 'Остаток сверён' else 'Ручная корректировка остатка' end,
      'details',(client_row->>'name')||' · '||(client_row->>'balance')||' → '||balance_next||' · без оплаты');
    client_row := client_row||jsonb_build_object('balance',balance_next,'reconciled',evt='reconcile');
    body := jsonb_set(body,array['clients',idx_c::text],client_row);
  elsif evt in ('move','remove') then
    previous_slot := (session_row->>'date')||' '||(session_row->>'time');
    if evt='move' then
      session_row := session_row||jsonb_build_object('date',event_day,'time',clock_label);
    else
      session_row := session_row||jsonb_build_object('status','cancelled','cancelledAt',now());
    end if;
    body := jsonb_set(body,array['sessions',idx_s::text],session_row);
    entry_row := jsonb_build_object('id',evt||':'||eid,'date',current_day,'clientId',cid,'change',change_fingerprint,
      'title',case when evt='move' then 'Перенос занятия' else 'Убран из записи' end,
      'details',(client_row->>'name')||' · '||previous_slot||case when evt='move' then ' → '||event_day::text||' '||clock_label else ' · без списания' end);
  else
    if coalesce(p_event->>'amount','') !~ '^[0-9]{1,7}$'
      or coalesce(p_event->>'addedSessions','') !~ '^[0-9]{1,3}$'
      or coalesce(p_event->>'blockPrice','0') !~ '^[0-9]{1,7}$' then raise exception 'Проверь сумму и количество занятий'; end if;
    payment := (p_event->>'amount')::integer;
    quantity := (p_event->>'addedSessions')::integer;
    full_price := coalesce((p_event->>'blockPrice')::integer,0);
    debt_now := (client_row->>'debt')::integer;
    if payment<1 or (quantity=0 and full_price<>0) or (quantity>0 and full_price<1)
       or payment>debt_now+full_price then raise exception 'Проверь сумму: она не должна превышать долг и стоимость нового блока'; end if;
    if quantity>0 then
      client_row := client_row||jsonb_build_object('balance',(client_row->>'balance')::integer+quantity,'price',full_price,'block',quantity);
    end if;
    client_row := jsonb_set(client_row,'{debt}',to_jsonb(debt_now+full_price-payment));
    body := jsonb_set(body,array['clients',idx_c::text],client_row);
    body := jsonb_set(body,'{payments}',(body->'payments')||jsonb_build_array(jsonb_build_object(
      'id',eid,'date',event_day,'clientId',cid,'amount',payment,'addedSessions',quantity,'blockPrice',full_price,'imported',false)));
    received_cents := payment::bigint*100;
    entry_row := jsonb_build_object('id','payment:'||eid,'date',event_day,'title','Оплата получена',
      'details',(client_row->>'name')||' · '||payment||' ₽ · занятий добавлено: '||quantity);
  end if;

  -- Linked personal cabinets mirror the journal balance, never create extra charges.
  if (evt in ('payment','balance','reconcile') or (evt='attendance' and status_new='done')) and client_row->>'profileId' is not null then
    update public.offline_clients o set sessions_remaining=greatest(0,coalesce((client_row->>'balance')::integer,0)),updated_at=now()
    where o.id::text=client_row->>'profileId' and o.trainer_id=owner_id and o.archived_at is null;
  end if;
  if event_day>=seed_week and event_day<seed_week+7 then
    body := body||jsonb_build_object('accruedCents',coalesce((body->>'accruedCents')::bigint,0)+added_cents,
      'receivedCents',coalesce((body->>'receivedCents')::bigint,0)+received_cents);
  end if;
  body := jsonb_set(body,'{history}',(body->'history')||jsonb_build_array(entry_row));
  update public.offline_journal_state_v786 s set payload=body,revision=s.revision+1,updated_at=now()
    where s.trainer_id=owner_id returning s.* into saved;
  return to_jsonb(saved);
end $function$
;


insert into public.offline_notification_rules(offline_client_id,trainer_id,enabled,before_minutes,duration_minutes,after_minutes,weight_reminder_enabled,weekly_checkin_enabled,recovery_enabled,records_enabled)
select o.id,o.trainer_id,true,180,60,15,false,false,false,false
from public.offline_clients o join public.offline_journal_state_v786 j on j.trainer_id=o.trainer_id
cross join lateral jsonb_array_elements(j.payload->'clients') c
join public.offline_progress_view_links l on l.offline_client_id=o.id and l.trainer_id=o.trainer_id
where c->>'profileId'=o.id::text and o.archived_at is null and l.notify_enabled and l.telegram_id is not null and l.revoked_at is null and l.expires_at>now()
on conflict(offline_client_id) do nothing;