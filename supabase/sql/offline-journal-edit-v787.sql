-- Explicit schedule edits and balance reconciliation for the owner-private journal.
create or replace function public.offline_journal_action_v786(p_revision integer,p_event jsonb)
returns jsonb language plpgsql security definer set search_path='' as $f$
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

  if event_day>=seed_week and event_day<seed_week+7 then
    body := body||jsonb_build_object('accruedCents',coalesce((body->>'accruedCents')::bigint,0)+added_cents,
      'receivedCents',coalesce((body->>'receivedCents')::bigint,0)+received_cents);
  end if;
  body := jsonb_set(body,'{history}',(body->'history')||jsonb_build_array(entry_row));
  update public.offline_journal_state_v786 s set payload=body,revision=s.revision+1,updated_at=now()
    where s.trainer_id=owner_id returning s.* into saved;
  return to_jsonb(saved);
end $f$;
revoke all on function public.offline_journal_action_v786(integer,jsonb) from public,anon,authenticated;
grant execute on function public.offline_journal_action_v786(integer,jsonb) to authenticated;

