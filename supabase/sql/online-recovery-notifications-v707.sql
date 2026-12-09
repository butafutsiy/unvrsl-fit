alter table public.unvrsl_telegram_links add column if not exists notify_recovery boolean not null default true;
alter table public.unvrsl_telegram_outbox drop constraint unvrsl_telegram_outbox_kind_check;
alter table public.unvrsl_telegram_outbox add constraint unvrsl_telegram_outbox_kind_check check(kind in ('assigned','updated','workout','reminder','inactivity','workout_self','recovery'));
create or replace function public.unvrsl_recovery_candidates_v707(p_recipient uuid default null,p_now timestamptz default now(),p_window boolean default true)
returns table(recipient uuid,event_key text) language sql stable security invoker set search_path='' as $$
with eligible as (
 select l.*,p_now at time zone z.name local_now from public.unvrsl_telegram_links l
 join pg_catalog.pg_timezone_names z on z.name=l.reminder_tz
 where l.notification_enabled and l.smart_inactivity_enabled and l.notify_recovery and cardinality(l.reminder_days)>0
 and (p_recipient is null or l.user_id=p_recipient)
)
select e.user_id,'recovery:'||e.local_now::date::text
from eligible e
where not (extract(isodow from e.local_now)::smallint=any(e.reminder_days))
and (e.smart_inactivity_paused_until is null or e.local_now::date>e.smart_inactivity_paused_until)
and (not p_window or (e.local_now::time>=least(time '20:00',greatest(time '09:00',e.reminder_time))
 and e.local_now::time<least(time '20:00',greatest(time '09:00',e.reminder_time))+interval '30 minutes'))
and exists(select 1 from public.workouts w where w.user_id=e.user_id and w.workout_date=e.local_now::date-1
 and w.completed_sets>0 and case when jsonb_typeof(w.payload->'ended')='number' then (w.payload->>'ended')::numeric>0 else w.payload->'ended'='true'::jsonb end)
and not exists(select 1 from public.workouts w where w.user_id=e.user_id and w.workout_date=e.local_now::date and w.completed_sets>0)
and not exists(select 1 from public.unvrsl_telegram_outbox o where o.recipient=e.user_id and o.kind in ('reminder','workout_self') and o.status='sent' and (o.finished_at at time zone e.reminder_tz)::date=e.local_now::date)
$$;
revoke all on function public.unvrsl_recovery_candidates_v707(uuid,timestamptz,boolean) from public,anon,authenticated;
grant execute on function public.unvrsl_recovery_candidates_v707(uuid,timestamptz,boolean) to service_role;
CREATE OR REPLACE FUNCTION unvrsl_tg_private.tick()
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
 delete from public.unvrsl_telegram_replays where expires_at < now();
 delete from public.unvrsl_telegram_outbox where created_at < now()-interval '30 days' and kind<>'inactivity';
 update public.unvrsl_telegram_outbox set status='failed',finished_at=now() where status='claimed' and finished_at<now()-interval '10 minutes';
 update public.unvrsl_telegram_outbox set status='skipped',finished_at=now() where status='pending' and created_at<now()-interval '1 day';
 insert into public.unvrsl_telegram_outbox(recipient,event_key,kind)
 select l.user_id,'reminder:'||(v.local_now::date)::text,'reminder'
 from public.unvrsl_telegram_links l
 join pg_catalog.pg_timezone_names z on z.name=l.reminder_tz
 cross join lateral (select timezone(z.name,now()) as local_now) v
 where l.notification_enabled and extract(isodow from v.local_now)::smallint=any(l.reminder_days)
 and v.local_now>=v.local_now::date+l.reminder_time and v.local_now<v.local_now::date+l.reminder_time+interval '5 minutes'
 on conflict(recipient,event_key) do nothing;
 insert into public.unvrsl_telegram_outbox(recipient,event_key,kind)
 select r.recipient,r.event_key,'recovery' from public.unvrsl_recovery_candidates_v707(null,now(),true) r
 on conflict(recipient,event_key) do nothing;
 if extract(minute from now())::int % 5=0 then
   perform public.unvrsl_enqueue_inactivity_notifications();
 end if;
 if exists(select 1 from public.unvrsl_telegram_outbox where status='pending')
 or exists(select 1 from public.offline_progress_view_outbox where status='pending')
 or exists(select 1 from public.offline_notification_pilot where status='pending' and due_at<=now())
 or exists(select 1 from public.offline_notification_due_v705(now())) then
  perform net.http_post(url:='https://fibvmnkxvhthqopwknfv.supabase.co/functions/v1/unvrsl-telegram-notify',body:='{}'::jsonb,headers:=jsonb_build_object('Content-Type','application/json','x-unvrsl-dispatch-secret',(select dispatch_secret from public.unvrsl_telegram_worker_config where singleton)),timeout_milliseconds:=100000);
 end if;
end $function$
;