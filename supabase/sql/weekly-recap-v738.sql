alter table public.unvrsl_telegram_links add column if not exists notify_weekly_recap boolean;
create or replace function public.unvrsl_enqueue_weekly_recap_v738(p_now timestamptz default now()) returns void language plpgsql security invoker set search_path='' as $$
begin
 with local_settings as (
 select l.user_id,(p_now at time zone z.name)::date ld,(p_now at time zone z.name)::time lt,l.smart_inactivity_paused_until paused
 from public.unvrsl_telegram_links l join pg_catalog.pg_timezone_names z on z.name=l.reminder_tz
 where l.notification_enabled and coalesce(l.notify_weekly_recap,l.notify_own_workouts,false)
 ), due as (
 select l.* from local_settings l where extract(isodow from ld)=1 and lt>=time '09:00' and lt<time '09:30'
 and (paused is null or paused<ld)
 and exists(select 1 from public.workouts w where w.user_id=l.user_id and w.workout_date between ld-7 and ld-1 and coalesce(w.payload->>'pendingCompletion','false')<>'true'
 and coalesce(w.payload->>'status','') not in ('cancelled','canceled','discarded')
 and (case when jsonb_typeof(w.payload->'ended')='number' then (w.payload->>'ended')::numeric>0 else w.payload->'ended'='true'::jsonb or w.payload->>'status'='completed' end))
 ), inserted as (
 insert into public.unvrsl_site_notices_v718(recipient,event_key,category,title,body,local_date,expires_at)
 select user_id,'client:recap:'||(ld-7),'client_weekly_recap','Твоя неделя','Еженедельные итоги доступны в приложении.',ld,p_now+interval '2 hours' from due
 on conflict(recipient,event_key) do nothing returning recipient,event_key
 )
 insert into public.unvrsl_telegram_outbox(recipient,event_key,kind) select recipient,event_key,'site_notice' from inserted
 on conflict(recipient,event_key) do nothing;
end $$;
revoke all on function public.unvrsl_enqueue_weekly_recap_v738(timestamptz) from public,anon,authenticated;
grant execute on function public.unvrsl_enqueue_weekly_recap_v738(timestamptz) to service_role;
