create table public.offline_progress_view_links (
 id uuid primary key default gen_random_uuid(),
 trainer_id uuid not null references public.profiles(id) on delete cascade,
 offline_client_id uuid not null references public.offline_clients(id) on delete cascade,
 token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
 telegram_id bigint check (telegram_id>0),
 notify_enabled boolean not null default false,
 expires_at timestamptz not null default (now()+interval '180 days'),
 revoked_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(trainer_id,offline_client_id)
);
alter table public.offline_progress_view_links enable row level security;
revoke all on public.offline_progress_view_links from public,anon,authenticated;
grant select,insert,update,delete on public.offline_progress_view_links to authenticated,service_role;
create policy offline_view_select on public.offline_progress_view_links for select to authenticated using (trainer_id=(select auth.uid()));
create policy offline_view_insert on public.offline_progress_view_links for insert to authenticated with check (trainer_id=(select auth.uid()) and exists(select 1 from public.offline_clients c where c.id=offline_client_id and c.trainer_id=(select auth.uid()) and c.archived_at is null));
create policy offline_view_update on public.offline_progress_view_links for update to authenticated using (trainer_id=(select auth.uid())) with check (trainer_id=(select auth.uid()) and exists(select 1 from public.offline_clients c where c.id=offline_client_id and c.trainer_id=(select auth.uid())));
create policy offline_view_delete on public.offline_progress_view_links for delete to authenticated using (trainer_id=(select auth.uid()));
create table public.offline_progress_view_outbox (
 id uuid primary key default gen_random_uuid(),
 link_id uuid not null references public.offline_progress_view_links(id) on delete cascade,
 entry_id uuid not null,
 kind text not null check(kind in ('measurement','strength')),
 telegram_id bigint not null,
 status text not null default 'pending' check(status in ('pending','claimed','sent','skipped','failed')),
 created_at timestamptz not null default now(),
 finished_at timestamptz,
 unique(link_id,kind,entry_id)
);
alter table public.offline_progress_view_outbox enable row level security;
revoke all on public.offline_progress_view_outbox from public,anon,authenticated;
grant select,insert,update,delete on public.offline_progress_view_outbox to service_role;
create index offline_view_outbox_pending on public.offline_progress_view_outbox(created_at) where status='pending';
create schema if not exists unvrsl_offline_view_private;
revoke all on schema unvrsl_offline_view_private from public,anon,authenticated;
create function unvrsl_offline_view_private.enqueue() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.entry_source='trainer' and (select auth.uid())=new.trainer_id then
 insert into public.offline_progress_view_outbox(link_id,entry_id,kind,telegram_id)
 select l.id,new.id,tg_argv[0],l.telegram_id from public.offline_progress_view_links l
 join public.offline_clients c on c.id=l.offline_client_id and c.trainer_id=l.trainer_id
 where l.offline_client_id=new.offline_client_id and l.trainer_id=new.trainer_id and l.notify_enabled and l.telegram_id is not null and l.revoked_at is null and l.expires_at>now() and c.archived_at is null
 on conflict do nothing;
 end if;
 return new;
end $$;
revoke all on function unvrsl_offline_view_private.enqueue() from public,anon,authenticated;
create trigger offline_view_measurement after insert on public.offline_client_measurements for each row execute function unvrsl_offline_view_private.enqueue('measurement');
create trigger offline_view_strength after insert on public.offline_client_strengths for each row execute function unvrsl_offline_view_private.enqueue('strength');
create function public.unvrsl_offline_view_access(p_hash text,p_id uuid,p_tg bigint,p_action text,p_notify boolean default null) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare l public.offline_progress_view_links%rowtype;c public.offline_clients%rowtype;m jsonb;s jsonb;n jsonb;plan jsonb;w numeric;stale boolean:=false;updated timestamptz;
begin
 if p_tg is null or p_tg<=0 or p_action not in ('read','activate','settings') then return null;end if;
 select * into l from public.offline_progress_view_links x where ((p_hash is not null and x.token_hash=p_hash) or (p_hash is null and x.id=p_id)) and x.revoked_at is null and x.expires_at>now() for update;
 if not found then return null;end if;
 select * into c from public.offline_clients x where x.id=l.offline_client_id and x.trainer_id=l.trainer_id and x.archived_at is null;
 if not found then return null;end if;
 if l.telegram_id is null then
  if p_hash is null then return null;end if;
  if p_action='read' then return jsonb_build_object('activation_required',true);end if;
  if p_action<>'activate' then return null;end if;
  update public.offline_progress_view_links set telegram_id=p_tg,notify_enabled=coalesce(p_notify,false),updated_at=now() where id=l.id returning * into l;
 elsif l.telegram_id<>p_tg then return null;
 elsif p_action='settings' then
  update public.offline_progress_view_links set notify_enabled=coalesce(p_notify,false),updated_at=now() where id=l.id returning * into l;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('date',a.measure_date,'weight',a.weight_kg,'measurements',jsonb_strip_nulls(jsonb_build_object('waist',a.measurements->'waist','abdomen',a.measurements->'abdomen','hips',a.measurements->'hips','chest',a.measurements->'chest','thigh',a.measurements->'thigh','arm',a.measurements->'arm','calf',a.measurements->'calf')),'source',a.entry_source,'createdAt',a.created_at) order by a.measure_date,a.created_at,a.id),'[]'::jsonb) into m from public.offline_client_measurements a where a.offline_client_id=c.id and a.trainer_id=c.trainer_id;
 select coalesce(jsonb_agg(jsonb_build_object('date',a.measured_at,'key',a.exercise_key,'name',a.exercise_name,'weight',a.weight_kg,'reps',a.reps,'e1rm',a.e1rm,'rpe',a.rpe,'rir',a.rir,'isDeload',a.is_deload,'source',a.entry_source,'createdAt',a.created_at) order by a.measured_at,a.created_at,a.id),'[]'::jsonb) into s from public.offline_client_strengths a where a.offline_client_id=c.id and a.trainer_id=c.trainer_id;
 plan:=c.nutrition_plan;
 if jsonb_typeof(plan#>'{result,goals}')='object' then
  select weight_kg into w from public.offline_client_measurements where offline_client_id=c.id and trainer_id=c.trainer_id and weight_kg>0 order by measure_date desc,created_at desc,id desc limit 1;
  if plan#>>'{inputs,weight}' ~ '^[0-9]+([.][0-9]+)?$' and w is not null then stale:=abs((plan#>>'{inputs,weight}')::numeric-w)>.05;end if;
  if plan#>>'{inputs,height}' ~ '^[0-9]+([.][0-9]+)?$' and c.height_cm is not null then stale:=stale or abs((plan#>>'{inputs,height}')::numeric-c.height_cm)>.05;end if;
  if plan#>>'{inputs,age}' ~ '^[0-9]+$' and c.birth_date is not null then stale:=stale or (plan#>>'{inputs,age}')::int<>extract(year from age(current_date,c.birth_date))::int;end if;
  if c.sex in ('male','female') and plan#>>'{inputs,sex}' is not null then stale:=stale or plan#>>'{inputs,sex}'<>c.sex;end if;
  if not stale then n:=jsonb_build_object('updatedAt',plan->'updatedAt','bmr',plan#>'{result,bmr,value}','formula',plan#>'{result,bmr,formula}','activityFactor',plan#>'{result,activity,factor}','tdee',plan#>'{result,tdee}','goals',jsonb_build_object('cut',jsonb_build_object('title','Сушка','calories',plan#>'{result,goals,cut,calories}','protein',plan#>'{result,goals,cut,protein}','fat',plan#>'{result,goals,cut,fat}','carbs',plan#>'{result,goals,cut,carbs}'),'maintain',jsonb_build_object('title','Поддержание','calories',plan#>'{result,goals,maintain,calories}','protein',plan#>'{result,goals,maintain,protein}','fat',plan#>'{result,goals,maintain,fat}','carbs',plan#>'{result,goals,maintain,carbs}'),'gain',jsonb_build_object('title','Набор','calories',plan#>'{result,goals,gain,calories}','protein',plan#>'{result,goals,gain,protein}','fat',plan#>'{result,goals,gain,fat}','carbs',plan#>'{result,goals,gain,carbs}')));end if;
 end if;
 select greatest(c.updated_at,(select max(created_at) from public.offline_client_measurements where offline_client_id=c.id and trainer_id=c.trainer_id),(select max(created_at) from public.offline_client_strengths where offline_client_id=c.id and trainer_id=c.trainer_id)) into updated;
 return jsonb_build_object('data',jsonb_build_object('client',jsonb_build_object('name',c.display_name,'height',c.height_cm,'age',case when c.birth_date is not null then extract(year from age(current_date,c.birth_date))::int else null end,'targetWeight',c.target_weight_kg),'nutrition',n,'nutritionGoal',c.nutrition_goal,'measurements',m,'strengths',s,'generatedAt',updated),'updated_at',updated,'notify_enabled',l.notify_enabled,'viewer_source','client');
end $$;
revoke all on function public.unvrsl_offline_view_access(text,uuid,bigint,text,boolean) from public,anon,authenticated;
grant execute on function public.unvrsl_offline_view_access(text,uuid,bigint,text,boolean) to service_role;
