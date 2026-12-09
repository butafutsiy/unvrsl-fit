alter table public.checkins add column if not exists training_satisfaction smallint check(training_satisfaction between 1 and 5);
alter table public.checkins alter column sleep drop not null;
alter table public.unvrsl_client_feedback add column if not exists training_satisfaction smallint check(training_satisfaction between 1 and 5);
alter table public.unvrsl_client_feedback drop constraint unvrsl_client_feedback_check2;
alter table public.unvrsl_client_feedback add constraint unvrsl_client_feedback_check2 check(kind<>'weekly' or (energy is not null and recovery is not null and mood is not null and motivation is not null and (sleep is not null or training_satisfaction is not null)));
CREATE OR REPLACE FUNCTION public.unvrsl_offline_feedback_v710(p_hash text, p_id uuid, p_tg bigint, p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare l public.offline_progress_view_links%rowtype;
 k text; d date:=(now() at time zone 'Asia/Irkutsk')::date; r uuid; n text;
begin
 if p_tg is null or p_tg<=0 or p_action not in ('read','submit') then return null;end if;
 select * into l from public.offline_progress_view_links x
 where ((p_hash is not null and x.token_hash=p_hash) or (p_hash is null and x.id=p_id))
 and x.telegram_id=p_tg and x.revoked_at is null and x.expires_at>now() for update;
 if not found or not exists(select 1 from public.offline_clients c where c.id=l.offline_client_id and c.trainer_id=l.trainer_id and c.archived_at is null) then return null;end if;
 if p_action='submit' then
  if jsonb_typeof(p_payload)<>'object' then raise exception 'invalid_feedback' using errcode='22023';end if;
  k:=p_payload->>'kind';r:=(p_payload->>'requestId')::uuid;n:=coalesce(btrim(p_payload->>'note'),'');
  if k is null or k not in ('session','weekly','question','reschedule') or r is null or char_length(n)>1000 then raise exception 'invalid_feedback' using errcode='22023';end if;
  if not exists(select 1 from public.unvrsl_client_feedback f where f.offline_client_id=l.offline_client_id and f.request_id=r) then
   if (select count(*) from public.unvrsl_client_feedback f where f.offline_client_id=l.offline_client_id and f.created_at>now()-interval '1 hour')>=10 then raise exception 'rate_limited' using errcode='22023';end if;
   if k='weekly' then d:=d-(extract(isodow from d)::int-1);end if;
   insert into public.unvrsl_client_feedback(trainer_id,offline_client_id,kind,entry_date,request_id,note,difficulty,feeling,pain,sleep,energy,recovery,mood,motivation,weekly_fatigue,weekly_performance,training_satisfaction)
   values(l.trainer_id,l.offline_client_id,k,d,r,n,case when k='session' then (p_payload->>'difficulty')::smallint end,case when k='session' then (p_payload->>'feeling')::smallint end,case when k='session' then p_payload->>'pain' end,case when k='weekly' then (p_payload->>'sleep')::smallint end,case when k='weekly' then (p_payload->>'energy')::smallint end,case when k='weekly' then (p_payload->>'recovery')::smallint end,case when k='weekly' then (p_payload->>'mood')::smallint end,case when k='weekly' then (p_payload->>'motivation')::smallint end,case when k='weekly' then (p_payload->>'weekly_fatigue')::smallint end,case when k='weekly' then (p_payload->>'weekly_performance')::smallint end,case when k='weekly' then (p_payload->>'training_satisfaction')::smallint end)
   on conflict do nothing;
  end if;
 end if;
 return jsonb_build_object('feedback',coalesce((select jsonb_agg(to_jsonb(f)-'trainer_id'-'user_id'-'offline_client_id'-'request_id' order by f.created_at desc) from (select * from public.unvrsl_client_feedback x where x.offline_client_id=l.offline_client_id and x.trainer_id=l.trainer_id order by x.created_at desc limit 30) f),'[]'::jsonb));
end $function$
;