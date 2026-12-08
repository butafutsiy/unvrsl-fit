-- Preserve active links without reviving already expired or revoked links.
alter table public.offline_progress_view_links alter column expires_at set default 'infinity'::timestamptz;
alter table public.offline_progress_website_links alter column expires_at set default 'infinity'::timestamptz;
alter table public.offline_progress_shares alter column expires_at set default 'infinity'::timestamptz;
update public.offline_progress_view_links set expires_at='infinity' where revoked_at is null and expires_at>now() and expires_at<>'infinity';
update public.offline_progress_website_links set expires_at='infinity' where revoked_at is null and expires_at>now() and expires_at<>'infinity';
update public.offline_progress_shares set expires_at='infinity' where revoked_at is null and expires_at>now() and expires_at<>'infinity';

create function public.unvrsl_offline_view_submit(p_hash text,p_id uuid,p_tg bigint,p_kind text,p_payload jsonb,p_request uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare l public.offline_progress_view_links%rowtype;
 v_date date; v_note text; v_text text; v_weight numeric; v_reps integer; v_e1rm numeric;
 v_name text; v_key text; v_measurements jsonb:='{}'; v_field text; v_value numeric;
 v_count integer; v_exists boolean; v_now timestamptz:=now();
begin
 if p_tg is null or p_tg<=0 or p_request is null or p_kind is null or p_kind not in ('measurement','strength') or jsonb_typeof(p_payload) is distinct from 'object' then
  raise exception 'invalid_entry' using errcode='22023';
 end if;
 select * into l from public.offline_progress_view_links x
 where ((p_hash is not null and x.token_hash=p_hash) or (p_hash is null and x.id=p_id))
 and x.telegram_id=p_tg and x.revoked_at is null and x.expires_at>now() for update;
 if not found then return null;end if;
 perform 1 from public.offline_clients c where c.id=l.offline_client_id and c.trainer_id=l.trainer_id and c.archived_at is null;
 if not found then return null;end if;
 if p_kind='measurement' then
  select exists(select 1 from public.offline_client_measurements m where m.id=p_request and m.offline_client_id=l.offline_client_id and m.trainer_id=l.trainer_id and m.entry_source='client') into v_exists;
 else
  select exists(select 1 from public.offline_client_strengths s where s.id=p_request and s.offline_client_id=l.offline_client_id and s.trainer_id=l.trainer_id and s.entry_source='client') into v_exists;
 end if;
 if v_exists then return public.unvrsl_offline_view_access(p_hash,p_id,p_tg,'read',false);end if;
 select (select count(*) from public.offline_client_measurements m where m.offline_client_id=l.offline_client_id and m.trainer_id=l.trainer_id and m.entry_source='client' and m.created_at>v_now-interval '1 hour')+
 (select count(*) from public.offline_client_strengths s where s.offline_client_id=l.offline_client_id and s.trainer_id=l.trainer_id and s.entry_source='client' and s.created_at>v_now-interval '1 hour') into v_count;
 if v_count>=20 then raise exception 'rate_limited' using errcode='22023';end if;
 v_date:=coalesce(nullif(btrim(p_payload->>'date'),''),current_date::text)::date;
 if v_date<current_date-3650 or v_date>current_date+1 then raise exception 'invalid_date' using errcode='22023';end if;
 v_note:=nullif(btrim(p_payload->>'note'),'');
 if char_length(coalesce(v_note,''))>500 then raise exception 'invalid_note' using errcode='22023';end if;
 v_text:=nullif(replace(btrim(p_payload->>'weight'),',','.'),'');
 if v_text is not null then
  if v_text !~ '^[0-9]{1,3}([.][0-9]{1,2})?$' then raise exception 'invalid_weight' using errcode='22023';end if;
  v_weight:=round(v_text::numeric,1);
 end if;
 if p_kind='measurement' then
  if v_weight is not null and (v_weight<20 or v_weight>400) then raise exception 'invalid_weight' using errcode='22023';end if;
  if p_payload ? 'measurements' and jsonb_typeof(p_payload->'measurements') is distinct from 'object' then raise exception 'invalid_measurements' using errcode='22023';end if;
  for v_field,v_text in select e.key,replace(btrim(e.value),',','.') from jsonb_each_text(coalesce(p_payload->'measurements','{}'::jsonb)) e loop
   if v_field not in ('chest','waist','abdomen','hips','thigh','arm','calf') or v_text is null or v_text !~ '^[0-9]{1,3}([.][0-9]{1,2})?$' then raise exception 'invalid_measurements' using errcode='22023';end if;
   v_value:=round(v_text::numeric,1);
   if v_value<10 or v_value>400 then raise exception 'invalid_measurements' using errcode='22023';end if;
   v_measurements:=v_measurements||jsonb_build_object(v_field,v_value);
  end loop;
  if v_weight is null and v_measurements='{}'::jsonb then raise exception 'empty_measurement' using errcode='22023';end if;
  insert into public.offline_client_measurements(id,offline_client_id,trainer_id,measure_date,weight_kg,measurements,notes,entry_source)
  values(p_request,l.offline_client_id,l.trainer_id,v_date,v_weight,v_measurements,v_note,'client');
 else
  v_name:=nullif(btrim(p_payload->>'exerciseName'),'');
  if v_name is null or char_length(v_name)>120 then raise exception 'invalid_exercise' using errcode='22023';end if;
  if v_weight is null or v_weight<=0 or v_weight>999 then raise exception 'invalid_weight' using errcode='22023';end if;
  v_text:=nullif(btrim(p_payload->>'reps'),'');
  if v_text is null or v_text !~ '^[0-9]{1,2}$' then raise exception 'invalid_reps' using errcode='22023';end if;
  v_reps:=v_text::int;if v_reps<1 or v_reps>30 then raise exception 'invalid_reps' using errcode='22023';end if;
  -- Exact existing name including equipment only. Ambiguous names get their own key.
  select case when count(distinct exercise_key)=1 then min(exercise_key) else null end into v_key from public.offline_client_strengths
  where trainer_id=l.trainer_id and offline_client_id=l.offline_client_id and lower(exercise_name)=lower(v_name);
  v_key:=coalesce(v_key,'client_'||substr(md5(lower(v_name)),1,24));
  v_e1rm:=round(case when v_reps=1 then v_weight else v_weight*(1+v_reps::numeric/30) end,1);
  insert into public.offline_client_strengths(id,offline_client_id,trainer_id,measured_at,exercise_key,exercise_name,weight_kg,reps,e1rm,notes,entry_source)
  values(p_request,l.offline_client_id,l.trainer_id,v_date,v_key,v_name,v_weight,v_reps,v_e1rm,v_note,'client');
 end if;
 update public.offline_clients set updated_at=v_now where id=l.offline_client_id and trainer_id=l.trainer_id and archived_at is null;
 if l.notify_enabled then
  insert into public.offline_progress_view_outbox(link_id,entry_id,kind,telegram_id) values(l.id,p_request,p_kind,l.telegram_id) on conflict do nothing;
 end if;
 return public.unvrsl_offline_view_access(p_hash,p_id,p_tg,'read',false);
end $$;
revoke all on function public.unvrsl_offline_view_submit(text,uuid,bigint,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.unvrsl_offline_view_submit(text,uuid,bigint,text,jsonb,uuid) to service_role;
-- Existing legacy client submissions also receive a confirmation, if Telegram consent exists.
create or replace function unvrsl_offline_view_private.enqueue() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (new.entry_source='trainer' and (select auth.uid())=new.trainer_id)
 or (new.entry_source='client' and new.submitted_via_share_id is not null and exists(
 select 1 from public.offline_progress_shares s where s.id=new.submitted_via_share_id and s.trainer_id=new.trainer_id and s.offline_client_id=new.offline_client_id and s.revoked_at is null and s.expires_at>now()
 )) then
 insert into public.offline_progress_view_outbox(link_id,entry_id,kind,telegram_id)
 select l.id,new.id,tg_argv[0],l.telegram_id from public.offline_progress_view_links l
 join public.offline_clients c on c.id=l.offline_client_id and c.trainer_id=l.trainer_id
 where l.offline_client_id=new.offline_client_id and l.trainer_id=new.trainer_id and l.notify_enabled and l.telegram_id is not null and l.revoked_at is null and l.expires_at>now() and c.archived_at is null
 on conflict do nothing;
 end if;
 return new;
end $$;
revoke all on function unvrsl_offline_view_private.enqueue() from public,anon,authenticated;
