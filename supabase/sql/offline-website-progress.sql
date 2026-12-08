create table public.offline_progress_website_links (
 trainer_id uuid not null references public.profiles(id) on delete cascade,
 offline_client_id uuid not null references public.offline_clients(id) on delete cascade,
 token_hash text not null unique check(token_hash ~ '^[0-9a-f]{64}$'),
 expires_at timestamptz not null default (now()+interval '180 days'),
 revoked_at timestamptz,
 primary key(trainer_id,offline_client_id)
);
alter table public.offline_progress_website_links enable row level security;
revoke all on public.offline_progress_website_links from public,anon,authenticated;
grant select,insert,update,delete on public.offline_progress_website_links to authenticated,service_role;
create policy offline_website_owner on public.offline_progress_website_links for all to authenticated
using (trainer_id=(select auth.uid())) with check (trainer_id=(select auth.uid()) and exists(select 1 from public.offline_clients c where c.id=offline_client_id and c.trainer_id=(select auth.uid()) and c.archived_at is null));
create function public.unvrsl_offline_website_read(p_hash text) returns jsonb language plpgsql security invoker set search_path='' as $$
declare c public.offline_clients%rowtype;m jsonb;s jsonb;n jsonb;plan jsonb;w numeric;stale boolean:=false;updated timestamptz;
begin
 if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then return null;end if;
 select x.* into c from public.offline_clients x join public.offline_progress_website_links l on l.offline_client_id=x.id and l.trainer_id=x.trainer_id where l.token_hash=p_hash and l.revoked_at is null and l.expires_at>now() and x.archived_at is null;
 if not found then return null;end if;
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
 return jsonb_build_object('data',jsonb_build_object('client',jsonb_build_object('name',c.display_name,'height',c.height_cm,'age',case when c.birth_date is not null then extract(year from age(current_date,c.birth_date))::int else null end,'targetWeight',c.target_weight_kg),'nutrition',n,'nutritionGoal',c.nutrition_goal,'measurements',m,'strengths',s,'generatedAt',updated),'updated_at',updated,'notify_enabled',false,'viewer_source','client');
end $$;
revoke all on function public.unvrsl_offline_website_read(text) from public,anon,authenticated;
grant execute on function public.unvrsl_offline_website_read(text) to service_role;
