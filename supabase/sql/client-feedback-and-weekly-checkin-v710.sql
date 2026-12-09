
alter table public.checkins add column if not exists recovery smallint check(recovery between 1 and 5);
alter table public.checkins add column if not exists mood smallint check(mood between 1 and 5);
alter table public.checkins add column if not exists motivation smallint check(motivation between 1 and 5);
alter table public.checkins alter column stress drop not null;
alter table public.checkins alter column soreness drop not null;
alter table public.checkins alter column appetite drop not null;

create table public.unvrsl_client_feedback (
 id uuid primary key default gen_random_uuid(),
 trainer_id uuid not null,
 user_id uuid,
 offline_client_id uuid references public.offline_clients(id) on delete cascade,
 kind text not null check(kind in ('session','weekly','question','reschedule')),
 entry_date date not null default current_date,
 workout_ref text,
 request_id uuid not null default gen_random_uuid(),
 difficulty smallint check(difficulty between 1 and 10),
 feeling smallint check(feeling between 1 and 5),
 pain text check(pain in ('no','little','yes')),
 sleep smallint check(sleep between 1 and 5),
 energy smallint check(energy between 1 and 5),
 recovery smallint check(recovery between 1 and 5),
 mood smallint check(mood between 1 and 5),
 motivation smallint check(motivation between 1 and 5),
 note text not null default '' check(char_length(note)<=1000),
 trainer_reply text not null default '' check(char_length(trainer_reply)<=1000),
 reviewed_at timestamptz,
 created_at timestamptz not null default now(),
 check((user_id is null)<>(offline_client_id is null)),
 check((kind='session' and difficulty is not null and feeling is not null and pain is not null) or kind<>'session'),
 check((kind='weekly' and sleep is not null and energy is not null and recovery is not null and mood is not null and motivation is not null) or kind<>'weekly'),
 check(kind not in ('question','reschedule') or length(btrim(note))>0),
 check(user_id is null or kind<>'session' or workout_ref is not null)
);
create unique index unvrsl_feedback_offline_request on public.unvrsl_client_feedback(offline_client_id,request_id) where offline_client_id is not null;
create unique index unvrsl_feedback_offline_daily on public.unvrsl_client_feedback(offline_client_id,kind,entry_date) where offline_client_id is not null and kind in ('weekly','session');
create unique index unvrsl_feedback_online_session on public.unvrsl_client_feedback(user_id,trainer_id,workout_ref) where user_id is not null and kind='session';
create index unvrsl_feedback_trainer_inbox on public.unvrsl_client_feedback(trainer_id,created_at desc);
alter table public.unvrsl_client_feedback enable row level security;
revoke all on public.unvrsl_client_feedback from public,anon,authenticated;
grant select on public.unvrsl_client_feedback to authenticated;
grant insert (trainer_id,user_id,kind,entry_date,workout_ref,request_id,difficulty,feeling,pain,sleep,energy,recovery,mood,motivation,note) on public.unvrsl_client_feedback to authenticated;
grant update(trainer_reply,reviewed_at) on public.unvrsl_client_feedback to authenticated;
grant select,insert,update on public.unvrsl_client_feedback to service_role;
create policy feedback_read on public.unvrsl_client_feedback for select to authenticated using (
 (user_id=(select auth.uid())) or
 (trainer_id=(select auth.uid()) and (
  (offline_client_id is not null and exists(select 1 from public.offline_clients c where c.id=offline_client_id and c.trainer_id=(select auth.uid()) and c.archived_at is null))
  or (user_id is not null and exists(select 1 from public.trainer_clients t where t.trainer_id=(select auth.uid()) and t.client_id=user_id and t.status='active' and t.archived_at is null))
 ))
);
create policy feedback_online_insert on public.unvrsl_client_feedback for insert to authenticated with check(
 user_id=(select auth.uid()) and offline_client_id is null and kind in ('session','question')
 and exists(select 1 from public.trainer_clients t where t.client_id=(select auth.uid()) and t.trainer_id=unvrsl_client_feedback.trainer_id and t.status='active' and t.archived_at is null)
 and (kind<>'session' or exists(select 1 from public.workouts w where w.user_id=(select auth.uid()) and w.external_id=workout_ref and w.workout_date=entry_date and w.completed_sets>0 and case when jsonb_typeof(w.payload->'ended')='number' then (w.payload->>'ended')::numeric>0 else w.payload->'ended'='true'::jsonb end))
);
create policy feedback_trainer_reply on public.unvrsl_client_feedback for update to authenticated using(
 trainer_id=(select auth.uid()) and ((offline_client_id is not null and exists(select 1 from public.offline_clients c where c.id=offline_client_id and c.trainer_id=(select auth.uid()) and c.archived_at is null)) or (user_id is not null and exists(select 1 from public.trainer_clients t where t.trainer_id=(select auth.uid()) and t.client_id=user_id and t.status='active' and t.archived_at is null)))
) with check(
 trainer_id=(select auth.uid()) and ((offline_client_id is not null and exists(select 1 from public.offline_clients c where c.id=offline_client_id and c.trainer_id=(select auth.uid()) and c.archived_at is null)) or (user_id is not null and exists(select 1 from public.trainer_clients t where t.trainer_id=(select auth.uid()) and t.client_id=user_id and t.status='active' and t.archived_at is null)))
);
create or replace function public.unvrsl_offline_feedback_v710(p_hash text,p_id uuid,p_tg bigint,p_action text,p_payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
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
   insert into public.unvrsl_client_feedback(trainer_id,offline_client_id,kind,entry_date,request_id,note,difficulty,feeling,pain,sleep,energy,recovery,mood,motivation)
   values(l.trainer_id,l.offline_client_id,k,d,r,n,case when k='session' then (p_payload->>'difficulty')::smallint end,case when k='session' then (p_payload->>'feeling')::smallint end,case when k='session' then p_payload->>'pain' end,case when k='weekly' then (p_payload->>'sleep')::smallint end,case when k='weekly' then (p_payload->>'energy')::smallint end,case when k='weekly' then (p_payload->>'recovery')::smallint end,case when k='weekly' then (p_payload->>'mood')::smallint end,case when k='weekly' then (p_payload->>'motivation')::smallint end)
   on conflict do nothing;
  end if;
 end if;
 return jsonb_build_object('feedback',coalesce((select jsonb_agg(to_jsonb(f)-'trainer_id'-'user_id'-'offline_client_id'-'request_id' order by f.created_at desc) from (select * from public.unvrsl_client_feedback x where x.offline_client_id=l.offline_client_id and x.trainer_id=l.trainer_id order by x.created_at desc limit 30) f),'[]'::jsonb));
end $$;
revoke all on function public.unvrsl_offline_feedback_v710(text,uuid,bigint,text,jsonb) from public,anon,authenticated;
grant execute on function public.unvrsl_offline_feedback_v710(text,uuid,bigint,text,jsonb) to service_role;
