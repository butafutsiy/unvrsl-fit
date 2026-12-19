-- Refresh the next Irkutsk week from the finalized current week's schedule.
create or replace function public.offline_journal_sunday_plan_v817(p_body jsonb,p_sunday date)
returns jsonb language plpgsql security invoker set search_path='' as $plan$
declare
  cfg jsonb := p_body->'repeatWeek';
  start_week date := p_sunday-6;
  next_week date := p_sunday+1;
  rows jsonb := coalesce(p_body->'sessions','[]'::jsonb);
  new_rows jsonb;
  slots jsonb;
  result jsonb;
begin
  if extract(isodow from p_sunday)<>7 or cfg->'enabled' is distinct from 'true'::jsonb
    or coalesce((cfg->>'first')::date,next_week)>next_week
    or coalesce((cfg->>'finalizedFor')::date,'1900-01-01'::date)>=next_week then return p_body; end if;
  -- An entirely missing source is not an instruction to erase a week.
  if not exists(select 1 from jsonb_array_elements(rows) s where s->>'date' between start_week::text and p_sunday::text) then return p_body; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.day,x.time,x."clientId"),'[]'::jsonb) into slots
  from (
    select distinct (s->>'date')::date-start_week as day,s->>'time' as time,s->>'clientId' "clientId"
    from jsonb_array_elements(rows) s join lateral jsonb_array_elements(p_body->'clients') c on c->>'id'=s->>'clientId'
    where s->>'date' between start_week::text and p_sunday::text
      and s->>'status' in ('done','skip','planned','unmarked')
      and s->>'time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      and c->'paused' is distinct from 'true'::jsonb
  ) x;
  if jsonb_array_length(slots)>200 then raise exception 'Weekly source exceeds the journal limit'; end if;

  with all_rows as materialized (
    select r, i, r->>'id' id, r->>'date' as day, r->>'time' tm, r->>'clientId' cid from jsonb_array_elements(rows) with ordinality t(r,i)
  ), marked as materialized (
    select *, coalesce(day between next_week::text and (next_week+6)::text
      and r->'weeklyRepeat'='true'::jsonb and r->>'status'='planned'
      and r->'locked' is distinct from 'true'::jsonb and r->>'recordedAt' is null
      and id='repeat:'||day||':'||tm||':'||cid
      and not exists(select 1 from jsonb_array_elements(coalesce(p_body->'history','[]'::jsonb)) h
        where left(h->>'id',5)='move:' and starts_with(h->>'change',id||':')),false) automatic
    from all_rows
  ), desired as (
    select (next_week+(s->>'day')::int)::text as day,s->>'time' tm,s->>'clientId' cid,
      'repeat:'||(next_week+(s->>'day')::int)::text||':'||(s->>'time')||':'||(s->>'clientId') id
    from jsonb_array_elements(slots) s
  ), kept as materialized (
    select m.* from marked m where not automatic or exists(select 1 from desired d where d.id=m.id)
  ), appended as (
    select d.*,jsonb_build_object('id',d.id,'date',d.day,'time',d.tm,'clientId',d.cid,'status','planned','weeklyRepeat',true) r
    from desired d where not exists(
      select 1 from kept k where k.id=d.id or (k.day=d.day and not k.automatic and
        (k.cid=d.cid and (k.tm=d.tm or k.r->>'status' is distinct from 'cancelled')
         or k.tm=d.tm and k.r->>'status' is distinct from 'cancelled'))
    )
    and not exists(
      select 1 from kept k where not k.automatic and k.r->'weeklyRepeat'='true'::jsonb
        and starts_with(k.id,'repeat:'||d.day||':') and k.cid=d.cid
    )
  )
  select coalesce((select jsonb_agg(k.r order by k.i) from kept k),'[]'::jsonb)||
    coalesce((select jsonb_agg(a.r order by a.day,a.tm,a.cid) from appended a),'[]'::jsonb) into new_rows;

  result := jsonb_set(p_body,'{sessions}',new_rows);
  result := jsonb_set(result,'{repeatWeek}',cfg||jsonb_build_object('source',start_week,'slots',slots,'finalizedFor',next_week));
  -- Preserve the rolling horizon, without touching saved entries in later weeks.
  result := public.offline_journal_expand_repeat_v816(result,next_week);
  return result;
end
$plan$;
revoke all on function public.offline_journal_sunday_plan_v817(jsonb,date) from public,anon,authenticated;

create or replace function public.offline_journal_roll_repeat_v816()
returns integer language plpgsql security invoker set search_path='' as $roll$
declare
  local_now timestamp := now() at time zone 'Asia/Irkutsk';
  d date := local_now::date;
  j record;
  n integer := 0;
  b jsonb;
begin
  if extract(isodow from d)<>7 or local_now::time < time '08:00' then return 0; end if;
  for j in select trainer_id,payload from public.offline_journal_state_v786
     where payload->'repeatWeek'->'enabled'='true'::jsonb
       and coalesce((payload->'repeatWeek'->>'finalizedFor')::date,'1900-01-01'::date)<d+1
     for update skip locked
  loop
    b := public.offline_journal_sunday_plan_v817(j.payload,d);
    if b is distinct from j.payload then
      update public.offline_journal_state_v786 set payload=b,revision=revision+1,updated_at=now() where trainer_id=j.trainer_id;
      n:=n+1;
    end if;
  end loop;
  return n;
end
$roll$;
revoke all on function public.offline_journal_roll_repeat_v816() from public,anon,authenticated,service_role;

do $test$
declare
  b jsonb := '{
    "repeatWeek":{"enabled":true,"first":"2026-12-21","through":"2027-03-15"},
    "clients":[{"id":"a","balance":4},{"id":"b"},{"id":"c"},{"id":"d"},{"id":"e","paused":true},{"id":"f"},{"id":"g"}],
    "payments":[{"amount":123}],"history":[],
    "sessions":[
      {"id":"a0","date":"2026-12-14","time":"09:00","clientId":"a","status":"skip","accruedCents":0},
      {"id":"b0","date":"2026-12-14","time":"09:00","clientId":"b","status":"done","accruedCents":30000},
      {"id":"c0","date":"2026-12-14","time":"11:00","clientId":"c","status":"planned"},
      {"id":"d0","date":"2026-12-14","time":"11:00","clientId":"d","status":"planned"},
      {"id":"e0","date":"2026-12-18","time":"11:00","clientId":"e","status":"done"},
      {"id":"f0","date":"2026-12-18","time":"12:00","clientId":"f","status":"done"},
      {"id":"g0","date":"2026-12-18","time":"15:00","clientId":"g","status":"done"},
      {"id":"repeat:2026-12-21:09:00:a","date":"2026-12-21","time":"09:00","clientId":"a","status":"cancelled","weeklyRepeat":true},
      {"id":"repeat:2026-12-21:10:00:b","date":"2026-12-21","time":"10:00","clientId":"b","status":"planned","weeklyRepeat":true},
      {"id":"repeat:2026-12-21:11:00:c","date":"2026-12-22","time":"11:00","clientId":"c","status":"planned","weeklyRepeat":true},
      {"id":"repeat:2026-12-25:11:00:e","date":"2026-12-25","time":"11:00","clientId":"e","status":"planned","weeklyRepeat":true},
      {"id":"custom","date":"2026-12-25","time":"12:00","clientId":"a","status":"planned"},
      {"id":"later","date":"2026-12-28","time":"09:00","clientId":"a","status":"planned"}
    ]}'::jsonb;
  x jsonb;
begin
  x:=public.offline_journal_sunday_plan_v817(b,date '2026-12-20');
  if (x-'sessions'-'repeatWeek') is distinct from (b-'sessions'-'repeatWeek')
    or x#>>'{repeatWeek,finalizedFor}' is distinct from '2026-12-21'
    or (select count(*) from jsonb_array_elements(x->'sessions'))<>14
    or not (x->'sessions' @> '[{"id":"repeat:2026-12-21:09:00:a","status":"cancelled"},{"id":"repeat:2026-12-21:09:00:b","status":"planned"},{"id":"repeat:2026-12-21:11:00:d","status":"planned"},{"id":"repeat:2026-12-25:15:00:g","status":"planned"},{"id":"repeat:2026-12-21:11:00:c","date":"2026-12-22"},{"id":"custom"},{"id":"later"},{"id":"b0","status":"done","accruedCents":30000}]'::jsonb)
    or (x->'sessions' @> '[{"id":"repeat:2026-12-25:12:00:f"}]'::jsonb)
    or (x->'sessions' @> '[{"id":"repeat:2026-12-25:11:00:e"}]'::jsonb)
    or (x->'sessions' @> '[{"id":"repeat:2026-12-21:10:00:b"}]'::jsonb)
    or public.offline_journal_sunday_plan_v817(x,date '2026-12-20') is distinct from x
    or public.offline_journal_sunday_plan_v817(b,date '2026-12-19') is distinct from b then
    raise exception 'Journal rollout safety fixture failed';
  end if;
end
$test$;

-- First run at 08:00 Irkutsk (00:00 GMT), retries get skipped after finalization.
do $cron_guard$
begin
  if current_setting('cron.timezone',true) is distinct from 'GMT'
    or not exists(select 1 from cron.job where jobname='unvrsl-offline-journal-repeat-v816' and command='select public.offline_journal_roll_repeat_v816()') then
    raise exception 'Unexpected journal cron configuration';
  end if;
end
$cron_guard$;
select cron.schedule('unvrsl-offline-journal-repeat-v816','0,5,10 0 * * 0',$job$select public.offline_journal_roll_repeat_v816()$job$);
