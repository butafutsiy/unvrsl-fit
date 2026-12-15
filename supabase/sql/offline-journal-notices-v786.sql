-- Apply after the owner-private v786 journal state and v718 site inbox.
-- No coach or client alerts are queued for accounts without an imported journal.
create or replace function public.offline_journal_notices_v786(p_now timestamptz default now())
returns integer language plpgsql security invoker set search_path='' as $fn$
declare
  loc timestamp := p_now at time zone 'Asia/Irkutsk';
  local_day date := loc::date;
  local_time time := loc::time;
  is_morning boolean;
  n integer;
begin
  if extract(isodow from local_day)=7 then return 0; end if;
  is_morning := local_time>=time '07:00' and local_time<time '07:30';
  if not is_morning and not (local_time>=time '22:00' and local_time<time '22:30') then return 0; end if;

  with sessions as materialized (
    select j.trainer_id, s->>'date' as day, s->>'time' as tm, s->>'status' as status,
      regexp_replace(c->>'name','[[:cntrl:]]',' ','g') as name
    from public.offline_journal_state_v786 j
    cross join lateral jsonb_array_elements(j.payload->'sessions') s
    join lateral jsonb_array_elements(j.payload->'clients') c on c->>'id'=s->>'clientId'
    where s->>'date'>=local_day::text
      and s->>'status' in ('done','skip','planned')
      and s->>'time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      and (s->>'status'<>'planned' or c->'paused' is distinct from 'true'::jsonb)
  ), today as (
    select trainer_id,count(*) filter(where status='done') done,
      count(*) filter(where status='skip') skipped,count(*) filter(where status='planned') pending,
      string_agg(tm||' · '||name,chr(10) order by tm,name) filter(where status='planned') pending_lines
    from sessions where day=local_day::text group by trainer_id
  ), next_day as (
    select trainer_id,min(day) as day from sessions where day>local_day::text and status='planned' group by trainer_id
  ), grouped as (
    select s.trainer_id,s.day,s.tm,string_agg(s.name,', ' order by s.name) names
    from sessions s left join next_day nd on nd.trainer_id=s.trainer_id
    where (s.day=local_day::text and s.status<>'skip') or (s.day=nd.day and s.status='planned')
    group by s.trainer_id,s.day,s.tm
  ), lists as (
    select trainer_id,day,string_agg(tm||' · '||names,chr(10) order by tm) lines
    from grouped group by trainer_id,day
  )
  insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,local_date,expires_at,deliver_telegram)
  select t.trainer_id,
    'coach:offline-journal:'||case when is_morning then 'morning:' else 'evening:' end||local_day,
    case when is_morning then 'coach_offline_journal_morning' else 'coach_offline_journal_evening' end,
    case when is_morning then 'Офлайн-тренировки сегодня' else 'Итоги офлайн-тренировок' end,
    case when is_morning then 'Сетка на '||to_char(local_day,'DD.MM.YYYY')||':'||chr(10)||coalesce(tl.lines,'Нет активных записей.')
      else 'За '||to_char(local_day,'DD.MM.YYYY')||': проведено '||t.done||', пропуски '||t.skipped||', без отметки '||t.pending||'.'
        ||case when t.pending_lines is null then '' else chr(10)||'Проверь отметки:'||chr(10)||t.pending_lines end
        ||chr(10)||'Получено за день: '||fin.paid||' ₽. Долг по журналу: '||fin.debt||' ₽.'
        ||chr(10)||chr(10)||case when nd.day is null then 'Следующий тренировочный день не заполнен.'
          else 'Следующий тренировочный день ('||to_char(nd.day::date,'DD.MM.YYYY')||'):'||chr(10)||nl.lines end end,
    local_day,p_now+interval '24 hours',false
  from today t
  join public.offline_journal_state_v786 j on j.trainer_id=t.trainer_id
  cross join lateral (select
    coalesce((select sum((p->>'amount')::bigint) from jsonb_array_elements(j.payload->'payments') p where p->>'date'=local_day::text),0) paid,
    coalesce((select sum((c->>'debt')::bigint) from jsonb_array_elements(j.payload->'clients') c),0) debt) fin
  left join next_day nd on nd.trainer_id=t.trainer_id
  left join lists tl on tl.trainer_id=t.trainer_id and tl.day=local_day::text
  left join lists nl on nl.trainer_id=t.trainer_id and nl.day=nd.day
  where not is_morning or tl.lines is not null
  on conflict(recipient,event_key) do nothing;
  get diagnostics n = row_count;
  return n;
end;
$fn$;
revoke all on function public.offline_journal_notices_v786(timestamptz) from public,anon,authenticated;
grant execute on function public.offline_journal_notices_v786(timestamptz) to service_role;
