
create table if not exists public.offline_notification_rules (
 offline_client_id uuid primary key references public.offline_clients(id) on delete cascade,
 trainer_id uuid not null,
 enabled boolean not null default false,
 before_minutes integer check(before_minutes between 5 and 1440),
 duration_minutes integer not null default 60 check(duration_minutes between 15 and 240),
 after_minutes integer check(after_minutes between 0 and 180),
 inactivity_days integer check(inactivity_days between 2 and 90),
 records_days integer check(records_days between 3 and 90),
 inactivity_time time not null default '18:00',
 tone text not null default 'humor' check(tone in ('humor','neutral')),
 active_since timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.offline_notification_rules enable row level security;
revoke all on public.offline_notification_rules from public,anon,authenticated;
grant select,insert,update on public.offline_notification_rules to authenticated;
grant select on public.offline_notification_rules to service_role;
create policy offline_notification_rules_owner on public.offline_notification_rules for all to authenticated
 using (trainer_id=(select auth.uid()) and exists(select 1 from public.offline_clients c where c.id=offline_client_id and c.trainer_id=(select auth.uid()) and c.archived_at is null))
 with check (trainer_id=(select auth.uid()) and exists(select 1 from public.offline_clients c where c.id=offline_client_id and c.trainer_id=(select auth.uid()) and c.archived_at is null));
alter table public.offline_notification_pilot add column if not exists source text not null default 'pilot' check(source in ('pilot','schedule'));
alter table public.offline_notification_pilot add column if not exists reason text;
create or replace function public.save_offline_notification_rules_v705(p_client_id uuid,p_schedule jsonb,p_settings jsonb)
returns void language plpgsql security invoker set search_path='' as $$
declare u uuid := (select auth.uid());
begin
 if u is null or not exists(select 1 from public.offline_clients c where c.id=p_client_id and c.trainer_id=u and c.archived_at is null) then raise exception 'Клиент недоступен'; end if;
 if p_schedule is not null then perform public.replace_offline_client_schedule_v390(p_client_id,p_schedule); end if;
 insert into public.offline_notification_rules as r(offline_client_id,trainer_id,enabled,before_minutes,duration_minutes,after_minutes,inactivity_days,records_days,inactivity_time,tone)
 values(p_client_id,u,coalesce((p_settings->>'enabled')::boolean,false),(p_settings->>'before_minutes')::integer,coalesce((p_settings->>'duration_minutes')::integer,60),(p_settings->>'after_minutes')::integer,(p_settings->>'inactivity_days')::integer,(p_settings->>'records_days')::integer,coalesce((p_settings->>'inactivity_time')::time,'18:00'),coalesce(p_settings->>'tone','humor'))
 on conflict(offline_client_id) do update set enabled=excluded.enabled,before_minutes=excluded.before_minutes,duration_minutes=excluded.duration_minutes,after_minutes=excluded.after_minutes,inactivity_days=excluded.inactivity_days,records_days=excluded.records_days,inactivity_time=excluded.inactivity_time,tone=excluded.tone,active_since=case when excluded.enabled and not r.enabled then now() else r.active_since end,updated_at=now();
end $$;
revoke all on function public.save_offline_notification_rules_v705(uuid,jsonb,jsonb) from public,anon;
grant execute on function public.save_offline_notification_rules_v705(uuid,jsonb,jsonb) to authenticated;
create or replace function public.offline_notification_due_v705(p_now timestamptz)
returns table(link_id uuid,telegram_id bigint,kind text,due_at timestamptz,expires_at timestamptz,session_start timestamptz,reason text,tone text)
language sql stable security invoker set search_path='' as $$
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
 select a.lid,a.tid,'inactivity'::text kind,v.due,null::timestamptz starts,case when count(*)=2 then 'both' else min(v.reason) end reason,a.tone
 from last_activity a cross join lateral (values
 ('training'::text, (((a.last_training at time zone 'Asia/Irkutsk')::date+a.inactivity_days)+a.inactivity_time) at time zone 'Asia/Irkutsk'),
 ('records'::text, (((a.last_records at time zone 'Asia/Irkutsk')::date+a.records_days)+a.inactivity_time) at time zone 'Asia/Irkutsk')
 ) v(reason,due)
 where v.due is not null and not exists(select 1 from occ o where o.lid=a.lid and (o.starts at time zone 'Asia/Irkutsk')::date=(v.due at time zone 'Asia/Irkutsk')::date)
 group by a.lid,a.tid,v.due,a.tone
), all_rows as (select * from schedule_rows union all select * from inactivity_rows)
select lid,tid,kind,due,due+interval '30 minutes',starts,reason,tone from all_rows
where due<=p_now and due>p_now-interval '30 minutes'
$$;
revoke all on function public.offline_notification_due_v705(timestamptz) from public,anon,authenticated;
grant execute on function public.offline_notification_due_v705(timestamptz) to service_role;
