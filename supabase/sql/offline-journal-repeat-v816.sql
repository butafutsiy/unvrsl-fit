-- v816: materialize weekly journal templates without rewriting existing dates.
-- Only weeks not previously generated are expanded; dates and money already recorded are immutable here.
create or replace function public.offline_journal_expand_repeat_v816(p_body jsonb,p_today date)
returns jsonb language plpgsql security invoker set search_path='' as $expand$
declare
  template jsonb := p_body->'repeatWeek';
  first_week date;
  through_week date;
  target_week date := p_today-(extract(isodow from p_today)::int-1)+84;
  existing jsonb := coalesce(p_body->'sessions','[]'::jsonb);
  new_rows jsonb;
begin
  if template->'enabled' is distinct from 'true'::jsonb then return p_body; end if;
  first_week := greatest((template->>'first')::date,p_today-(extract(isodow from p_today)::int-1),coalesce((template->>'through')::date+7,'1900-01-01'::date));
  through_week := greatest(first_week,target_week);
  if coalesce((template->>'through')::date,'1900-01-01'::date)>=target_week then return p_body; end if;
  with prior as materialized (
    select r->>'id' id,r->>'date' as day,r->>'time' tm,r->>'clientId' cid from jsonb_array_elements(existing) r
    where r->>'date'>=first_week::text and r->>'date'<=(through_week+6)::text
  ), candidates as (
    select (first_week+7*w+(s->>'day')::int)::text as day,s->>'time' tm,s->>'clientId' cid
    from generate_series(0,(through_week-first_week)/7) w
    cross join jsonb_array_elements(template->'slots') s
    join lateral jsonb_array_elements(p_body->'clients') c on c->>'id'=s->>'clientId'
    where first_week+7*w+(s->>'day')::int>=p_today
  )
  select coalesce(jsonb_agg(jsonb_build_object('id','repeat:'||c.day||':'||c.tm||':'||c.cid,
      'date',c.day,'time',c.tm,'clientId',c.cid,'status','planned','weeklyRepeat',true) order by c.day,c.tm,c.cid),'[]'::jsonb)
  into new_rows from candidates c
  where not exists(select 1 from prior p where p.day=c.day and (p.tm=c.tm or p.cid=c.cid))
    and not exists(select 1 from prior p where p.id='repeat:'||c.day||':'||c.tm||':'||c.cid);
  return jsonb_set(jsonb_set(p_body,'{sessions}',existing||new_rows),'{repeatWeek,through}',to_jsonb(through_week));
end
$expand$;
revoke all on function public.offline_journal_expand_repeat_v816(jsonb,date) from public,anon,authenticated;
grant execute on function public.offline_journal_expand_repeat_v816(jsonb,date) to service_role;

create or replace function public.offline_journal_roll_repeat_v816()
returns integer language plpgsql security invoker set search_path='' as $roll$
declare
  d date := (now() at time zone 'Asia/Irkutsk')::date;
  next_horizon date := d-(extract(isodow from d)::int-1)+84;
  j record;
  n integer := 0;
  b jsonb;
begin
  for j in select trainer_id,payload from public.offline_journal_state_v786
     where payload->'repeatWeek'->'enabled'='true'::jsonb
       and coalesce((payload->'repeatWeek'->>'through')::date,'1900-01-01'::date)<next_horizon
     for update skip locked
  loop
    b := public.offline_journal_expand_repeat_v816(j.payload,d);
    update public.offline_journal_state_v786 set payload=b,revision=revision+1,updated_at=now() where trainer_id=j.trainer_id;
    n:=n+1;
  end loop;
  return n;
end
$roll$;
revoke all on function public.offline_journal_roll_repeat_v816() from public,anon,authenticated;
grant execute on function public.offline_journal_roll_repeat_v816() to service_role;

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
  source_week date;
  next_week date;
  repeat_slots jsonb;
  current_day date := (now() at time zone 'Asia/Irkutsk')::date;
  seed_week date;
  clock_label text := p_event->>'time';
  payment integer;
  quantity integer;
  full_price integer;
  debt_now integer;
  advance_now integer;
  advance_used integer;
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
  if evt in ('repeat_week','stop_repeat_week') then
    if eid is null or eid !~ '^[A-Za-z0-9_-]{8,100}$' then raise exception 'Неверный ключ операции'; end if;
    change_fingerprint := coalesce(p_event->>'week','');
    select val into entry_row from jsonb_array_elements(body->'history') x(val)
      where val->>'id'=evt||':'||eid;
    if found then
      if entry_row->>'change'=change_fingerprint then return to_jsonb(saved); end if;
      raise exception 'Этот ключ изменения уже использован';
    end if;
    if saved.revision is distinct from p_revision then
      raise exception using errcode='40001',message='Журнал уже изменился. Обнови данные и проверь операцию';
    end if;
    if evt='repeat_week' then
      if body->'repeatWeek'->'enabled'='true'::jsonb then raise exception 'Повтор недели уже включён'; end if;
      if change_fingerprint !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' then raise exception 'Проверь неделю'; end if;
      source_week := change_fingerprint::date;
      if extract(isodow from source_week)<>1 or source_week<seed_week-366 or source_week>current_day+90 then
        raise exception 'Выбери неделю с записями';
      end if;
      select jsonb_agg(to_jsonb(x) order by x.day,x.time,x."clientId") into repeat_slots from (
        select distinct (s->>'date')::date-source_week as day,s->>'time' as time,s->>'clientId' "clientId"
        from jsonb_array_elements(body->'sessions') s
        join lateral jsonb_array_elements(body->'clients') c on c->>'id'=s->>'clientId'
        where s->>'date' between source_week::text and (source_week+6)::text
        and s->>'status' in ('done','skip','planned','unmarked')
        and s->>'time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
        and c->'paused' is distinct from 'true'::jsonb
      ) x;
      if repeat_slots is null or jsonb_array_length(repeat_slots)>200 then raise exception 'Неделя пуста или содержит слишком много записей'; end if;
      next_week := greatest(source_week+7,current_day-(extract(isodow from current_day)::int-1)+7);
      body := jsonb_set(body,'{repeatWeek}',jsonb_build_object('enabled',true,'source',source_week,'first',next_week,'slots',repeat_slots));
      body := public.offline_journal_expand_repeat_v816(body,current_day);
    else
      if body->'repeatWeek'->'enabled' is distinct from 'true'::jsonb then return to_jsonb(saved); end if;
      body := jsonb_set(body,'{repeatWeek,enabled}','false'::jsonb);
    end if;
    entry_row := jsonb_build_object('id',evt||':'||eid,'date',current_day,'change',change_fingerprint,
      'title',case when evt='repeat_week' then 'Включено повторение недели' else 'Отключено повторение недели' end,
      'details',case when evt='repeat_week' then 'Шаблон с '||to_char(source_week,'DD.MM.YYYY')||' · без отметок и списаний' else 'Созданные записи сохранены' end);
    body := jsonb_set(body,'{history}',(body->'history')||jsonb_build_array(entry_row));
    update public.offline_journal_state_v786 s set payload=body,revision=s.revision+1,updated_at=now()
      where s.trainer_id=owner_id returning s.* into saved;
    return to_jsonb(saved);
  end if;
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

  if evt in ('payment','advance','schedule','balance','reconcile','move','remove','pause') and (eid is null or eid !~ '^[A-Za-z0-9_-]{8,100}$') then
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
  elsif evt in ('payment','advance','schedule') then
    if coalesce(p_event->>'date','') !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' then raise exception 'Укажи дату'; end if;
    event_day := (p_event->>'date')::date;
    if evt in ('payment','advance') then
      select val into entry_row from jsonb_array_elements(body->'payments') x(val) where val->>'id'=eid;
      if found then
        if coalesce(entry_row->>'kind','payment')=evt and entry_row->>'clientId'=cid and entry_row->>'date'=event_day::text
          and entry_row->>'amount'=p_event->>'amount'
          and entry_row->>'addedSessions'=coalesce(p_event->>'addedSessions',case when evt='advance' then '0' end)
          and coalesce(entry_row->>'blockPrice','0')=coalesce(p_event->>'blockPrice','0')
          and coalesce(entry_row->>'advanceUsed','0')=coalesce(p_event->>'advanceUsed','0') then return to_jsonb(saved); end if;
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
  elsif evt='pause' then
    event_day := current_day;
    if jsonb_typeof(p_event->'paused') is distinct from 'boolean' then raise exception 'Укажи статус паузы'; end if;
    change_fingerprint := p_event->>'paused';
    select val into entry_row from jsonb_array_elements(body->'history') x(val)
      where val->>'id'='pause:'||eid;
    if found then
      if entry_row->>'clientId'=cid and entry_row->>'change'=change_fingerprint then return to_jsonb(saved); end if;
      raise exception 'Этот ключ изменения уже использован';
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
  elsif evt='pause' then
    if coalesce((client_row->>'paused')::boolean,false)=change_fingerprint::boolean then return to_jsonb(saved); end if;
    client_row := client_row||jsonb_build_object('paused',change_fingerprint::boolean);
    body := jsonb_set(body,array['clients',idx_c::text],client_row);
    entry_row := jsonb_build_object('id','pause:'||eid,'date',current_day,'clientId',cid,'change',change_fingerprint,
      'title',case when change_fingerprint::boolean then 'Клиент поставлен на паузу' else 'Клиент возобновил занятия' end,
      'details',(client_row->>'name')||' · остаток и долг без изменений');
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
  elsif evt='advance' then
    if coalesce(p_event->>'amount','') !~ '^[0-9]{1,7}$'
       or coalesce(p_event->>'addedSessions','0') <> '0'
       or coalesce(p_event->>'blockPrice','0') <> '0'
       or coalesce(p_event->>'advanceUsed','0') <> '0' then raise exception 'Проверь сумму аванса'; end if;
    payment := (p_event->>'amount')::integer;
    if payment<1 then raise exception 'Аванс должен быть больше нуля'; end if;
    advance_now := coalesce((client_row->>'advanceBalance')::integer,0);
    client_row := client_row||jsonb_build_object('advanceBalance',advance_now+payment);
    body := jsonb_set(body,array['clients',idx_c::text],client_row);
    body := jsonb_set(body,'{payments}',(body->'payments')||jsonb_build_array(jsonb_build_object(
      'id',eid,'date',event_day,'clientId',cid,'amount',payment,'kind','advance','addedSessions',0,'blockPrice',0,'imported',false)));
    received_cents := payment::bigint*100;
    entry_row := jsonb_build_object('id','advance:'||eid,'date',event_day,'title','Аванс получен',
      'details',(client_row->>'name')||' · '||payment||' ₽ · без добавления занятий');
  else
    if coalesce(p_event->>'amount','') !~ '^[0-9]{1,7}$'
      or coalesce(p_event->>'addedSessions','') !~ '^[0-9]{1,3}$'
      or coalesce(p_event->>'blockPrice','0') !~ '^[0-9]{1,7}$'
      or coalesce(p_event->>'advanceUsed','0') !~ '^[0-9]{1,7}$' then raise exception 'Проверь сумму и количество занятий'; end if;
    payment := (p_event->>'amount')::integer;
    quantity := (p_event->>'addedSessions')::integer;
    full_price := coalesce((p_event->>'blockPrice')::integer,0);
    debt_now := (client_row->>'debt')::integer;
    advance_now := coalesce((client_row->>'advanceBalance')::integer,0);
    advance_used := coalesce((p_event->>'advanceUsed')::integer,0);
    if advance_used>advance_now then raise exception 'Аванса недостаточно'; end if;
    if payment+advance_used<1 or (quantity=0 and full_price<>0) or (quantity>0 and full_price<1)
       or payment+advance_used>debt_now+full_price then raise exception 'Проверь сумму: она не должна превышать долг и стоимость нового блока'; end if;
    if quantity>0 then
      client_row := client_row||jsonb_build_object('balance',(client_row->>'balance')::integer+quantity,'price',full_price,'block',quantity);
    end if;
    client_row := jsonb_set(client_row,'{debt}',to_jsonb(debt_now+full_price-payment-advance_used));
    if advance_used>0 then client_row := client_row||jsonb_build_object('advanceBalance',advance_now-advance_used); end if;
    body := jsonb_set(body,array['clients',idx_c::text],client_row);
    body := jsonb_set(body,'{payments}',(body->'payments')||jsonb_build_array(jsonb_build_object(
      'id',eid,'date',event_day,'clientId',cid,'amount',payment,'addedSessions',quantity,'blockPrice',full_price,'advanceUsed',advance_used,'kind','payment','imported',false)));
    received_cents := payment::bigint*100;
    entry_row := jsonb_build_object('id','payment:'||eid,'date',event_day,'title','Оплата получена',
      'details',(client_row->>'name')||' · '||payment||' ₽ · занятий добавлено: '||quantity);
  end if;

  -- Linked personal cabinets mirror the journal balance, never create extra charges.
  if (evt in ('payment','balance','reconcile') or (evt='attendance' and status_new='done')) and client_row->>'profileId' is not null then
    update public.offline_clients o set sessions_remaining=greatest(0,coalesce((client_row->>'balance')::integer,0)),updated_at=now()
    where o.id::text=client_row->>'profileId' and o.trainer_id=owner_id and o.archived_at is null;
  end if;
  if evt<>'pause' and event_day>=seed_week and event_day<seed_week+7 then
    body := body||jsonb_build_object('accruedCents',coalesce((body->>'accruedCents')::bigint,0)+added_cents,
      'receivedCents',coalesce((body->>'receivedCents')::bigint,0)+received_cents);
  end if;
  body := jsonb_set(body,'{history}',(body->'history')||jsonb_build_array(entry_row));
  update public.offline_journal_state_v786 s set payload=body,revision=s.revision+1,updated_at=now()
    where s.trainer_id=owner_id returning s.* into saved;
  return to_jsonb(saved);
end $function$;

CREATE OR REPLACE FUNCTION public.offline_effective_schedule_v787(p_trainer_id uuid, p_offline_client_id uuid, p_from date, p_to date)
 RETURNS TABLE(session_date date, scheduled_time time without time zone, session_status text, schedule_origin text)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with dates as (
  select p_from+i d from generate_series(0,least(60,p_to-p_from)) i where p_to>=p_from
), mapped as (
  select j.payload,c, (j.payload->>'weekStart')::date seed
  from public.offline_journal_state_v786 j
  cross join lateral jsonb_array_elements(j.payload->'clients') c
  join public.offline_clients o on o.trainer_id=j.trainer_id and o.id=p_offline_client_id and o.id::text=c->>'profileId' and o.archived_at is null
  where j.trainer_id=p_trainer_id
), journal as (
  select d.d session_date,(s->>'time')::time scheduled_time,s->>'status' session_status,'journal'::text schedule_origin
  from mapped m cross join lateral jsonb_array_elements(m.payload->'sessions') s
  join dates d on s->>'date'=d.d::text and (d.d>=m.seed or s->>'status'='done')
  where s->>'clientId'=m.c->>'id' and s->>'status' in ('planned','done')
    and (s->>'status'='done' or m.c->'paused' is distinct from 'true'::jsonb)
    and (s->>'status'='done' or s->'weeklyRepeat' is distinct from 'true'::jsonb)
    and s->>'time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
), legacy_raw as (
  select d.d session_date,s.start_time scheduled_time
  from public.offline_weekly_slots s join dates d on s.weekday=extract(isodow from d.d)
  where s.trainer_id=p_trainer_id and s.offline_client_id=p_offline_client_id and s.is_active
    and not exists(select 1 from public.offline_schedule_exceptions e where e.trainer_id=s.trainer_id and e.schedule_slot_id=s.id and e.original_date=d.d)
  union
  select e.new_date,e.new_time
  from public.offline_weekly_slots s join public.offline_schedule_exceptions e on e.trainer_id=s.trainer_id and e.schedule_slot_id=s.id and e.exception_type='move'
  join dates d on d.d=e.new_date
  where s.trainer_id=p_trainer_id and s.offline_client_id=p_offline_client_id and s.is_active
), legacy as (
  select x.session_date,x.scheduled_time,
    case when exists(select 1 from public.offline_session_events e where e.trainer_id=p_trainer_id and e.offline_client_id=p_offline_client_id and e.event_type='completed' and e.session_date=x.session_date and e.scheduled_time=x.scheduled_time) then 'done' else 'planned' end session_status,
    'legacy'::text schedule_origin
  from legacy_raw x where not exists(select 1 from mapped m where x.session_date>=m.seed)
)
select distinct on (a.session_date,a.scheduled_time) a.session_date,a.scheduled_time,a.session_status,a.schedule_origin
from (select * from journal union all select * from legacy) a
where exists(select 1 from public.offline_clients o where o.id=p_offline_client_id and o.trainer_id=p_trainer_id and o.archived_at is null)
order by a.session_date,a.scheduled_time,case when a.session_status='done' then 0 else 1 end;
$function$;

-- Keep a rolling 12-week horizon (Irkutsk).
select cron.schedule('unvrsl-offline-journal-repeat-v816','12 17 * * *',$job$select public.offline_journal_roll_repeat_v816()$job$);
