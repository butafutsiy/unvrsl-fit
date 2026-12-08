-- Archive client relationships and keep their training and billing history.
alter table public.trainer_clients add column if not exists archived_at timestamptz;
alter table public.offline_clients add column if not exists archived_at timestamptz;

create or replace function public.unvrsl_remove_trainer_client(p_kind text, p_client_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_trainer uuid := (select auth.uid());
  v_now timestamptz := clock_timestamp();
begin
  if v_trainer is null then raise exception 'AUTH_REQUIRED'; end if;

  if p_kind = 'online' then
    update public.trainer_clients
    set status = 'archived',
        archived_at = case when status = 'archived' then coalesce(archived_at, v_now) else v_now end
    where trainer_id = v_trainer and client_id = p_client_id;
    if not found then return false; end if;

    update public.plan_assignments
    set status = 'revoked', updated_at = v_now
    where trainer_id = v_trainer and client_id = p_client_id and status <> 'revoked';
    return true;
  end if;

  if p_kind = 'offline' then
    update public.offline_clients
    set archived_at = coalesce(archived_at, v_now)
    where trainer_id = v_trainer and id = p_client_id;
    if not found then return false; end if;

    update public.offline_progress_shares
    set revoked_at = v_now, updated_at = v_now
    where trainer_id = v_trainer and offline_client_id = p_client_id and revoked_at is null;

    -- Keep past exceptions and attendance events. Cancel the client's future moves and skips
    -- before making the underlying recurring time slots available again.
    delete from public.offline_schedule_exceptions e using public.offline_weekly_slots s
    where e.schedule_slot_id = s.id and e.trainer_id = v_trainer
      and s.trainer_id = v_trainer and s.offline_client_id = p_client_id
      and (e.original_date >= current_date or e.new_date >= current_date);

    update public.offline_weekly_slots
    set offline_client_id = null, updated_at = v_now
    where trainer_id = v_trainer and offline_client_id = p_client_id;
    return true;
  end if;

  raise exception 'INVALID_CLIENT_KIND';
end;
$$;

revoke all on function public.unvrsl_remove_trainer_client(text, uuid) from public, anon;
grant execute on function public.unvrsl_remove_trainer_client(text, uuid) to authenticated;

-- The client-facing policy also protects older assignments with a stale status.
alter policy "assignment visible to both" on public.plan_assignments
using (
  trainer_id = (select auth.uid())
  or (
    client_id = (select auth.uid())
    and status not in ('archived', 'revoked')
    and not exists (
      select 1 from public.trainer_clients tc
      where tc.trainer_id = plan_assignments.trainer_id
        and tc.client_id = plan_assignments.client_id and tc.status = 'archived'
    )
  )
);

-- Serialize assignment activation with relationship archival.
create or replace function unvrsl_tg_private.check_assignment_relation()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare v_status text;
begin
  if new.status <> 'active' then return new; end if;

  select status into v_status from public.trainer_clients
    where trainer_id = new.trainer_id and client_id = new.client_id for share;
  if v_status = 'archived' then raise exception 'CLIENT_ACCESS_REVOKED'; end if;
  return new;
end;
$$;

drop trigger if exists unvrsl_check_assignment_relation on public.plan_assignments;
create trigger unvrsl_check_assignment_relation
before insert or update of trainer_id, client_id, status on public.plan_assignments
for each row execute function unvrsl_tg_private.check_assignment_relation();

-- A stale trainer screen cannot reactivate a progress link after archival.
create or replace function unvrsl_tg_private.check_offline_share_client()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if new.revoked_at is not null then return new; end if;
  perform 1 from public.offline_clients
    where id = new.offline_client_id and trainer_id = new.trainer_id and archived_at is null for share;
  if not found then raise exception 'CLIENT_ACCESS_REVOKED'; end if;
  return new;
end;
$$;

drop trigger if exists unvrsl_check_offline_share_client on public.offline_progress_shares;
create trigger unvrsl_check_offline_share_client
before insert or update of trainer_id, offline_client_id, revoked_at on public.offline_progress_shares
for each row execute function unvrsl_tg_private.check_offline_share_client();

create or replace function unvrsl_tg_private.check_offline_slot_client()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if new.offline_client_id is null then return new; end if;
  perform 1 from public.offline_clients
    where id = new.offline_client_id and trainer_id = new.trainer_id and archived_at is null for share;
  if not found then raise exception 'CLIENT_ACCESS_REVOKED'; end if;
  return new;
end;
$$;

drop trigger if exists unvrsl_check_offline_slot_client on public.offline_weekly_slots;
create trigger unvrsl_check_offline_slot_client
before insert or update of trainer_id, offline_client_id on public.offline_weekly_slots
for each row execute function unvrsl_tg_private.check_offline_slot_client();

-- A new invite may reconnect an archived client. Previously issued links remain
-- invalid for that pair of accounts and stay usable for other recipients.
CREATE OR REPLACE FUNCTION public.accept_plan_invite(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  r record;
  trainer_name text;
  already_assigned boolean;
  last_removed_at timestamptz;
begin
  if uid is null then raise exception 'AUTH_REQUIRED'; end if;
  select i.id, i.trainer_id, i.plan_id, i.uses, i.max_uses,
         i.expires_at, i.created_at, p.title, p.version, p.snapshot, p.is_active
  into r
  from public.plan_invites i
  join public.plans p on p.id = i.plan_id and p.trainer_id = i.trainer_id
  where i.token = p_token
  for update of i;
  if not found or r.expires_at <= now() or not r.is_active then
    raise exception 'INVITE_INVALID';
  end if;
  if uid = r.trainer_id then raise exception 'TRAINER_CANNOT_ACCEPT_OWN_INVITE'; end if;

  select tc.archived_at into last_removed_at from public.trainer_clients tc
  where tc.trainer_id = r.trainer_id and tc.client_id = uid for update;
  if last_removed_at >= r.created_at then raise exception 'INVITE_INVALID'; end if;

  select exists (
    select 1 from public.plan_assignments a
    where a.plan_id = r.plan_id and a.client_id = uid
      and a.trainer_id = r.trainer_id and a.status = 'active'
  ) into already_assigned;
  if r.uses >= r.max_uses and not already_assigned then
    raise exception 'INVITE_INVALID';
  end if;

  if r.uses < r.max_uses then
    insert into public.trainer_clients(trainer_id, client_id, status)
    values(r.trainer_id, uid, 'active')
    on conflict(trainer_id, client_id) do update set status = 'active'
      where trainer_clients.archived_at is null or trainer_clients.archived_at < r.created_at;
    if not found then raise exception 'INVITE_INVALID'; end if;

    insert into public.plan_assignments(plan_id, trainer_id, client_id, version, snapshot, status, updated_at)
    values(r.plan_id, r.trainer_id, uid, r.version, r.snapshot, 'active', now())
    on conflict(plan_id, client_id) do update
    set version = excluded.version, snapshot = excluded.snapshot,
        status = 'active', updated_at = now();

    update public.plan_invites set uses = uses + 1 where id = r.id;
  end if;
  select display_name into trainer_name from public.profiles where id = r.trainer_id;
  return jsonb_build_object('plan_id',r.plan_id,'title',r.title,
    'version',r.version,'trainer_id',r.trainer_id,
    'trainer',coalesce(trainer_name,'Тренер'),'snapshot',r.snapshot);
end;
$function$;

CREATE OR REPLACE FUNCTION public.accept_trainer_invite(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  r record;
  trainer_name text;
begin
  if uid is null then raise exception 'AUTH_REQUIRED'; end if;

  select * into r
  from public.trainer_invites
  where token = p_token and expires_at > now() and uses < max_uses
  for update;

  if not found then raise exception 'INVITE_INVALID'; end if;
  if uid = r.trainer_id then raise exception 'TRAINER_CANNOT_ACCEPT_OWN_INVITE'; end if;

  insert into public.trainer_clients(trainer_id, client_id, status)
  values(r.trainer_id, uid, 'active')
  on conflict(trainer_id, client_id) do update set status='active'
    where trainer_clients.archived_at is null or trainer_clients.archived_at < r.created_at;
  if not found then raise exception 'INVITE_INVALID'; end if;

  update public.trainer_invites set uses = uses + 1 where id = r.id;
  select display_name into trainer_name from public.profiles where id = r.trainer_id;

  return jsonb_build_object(
    'trainer_id', r.trainer_id,
    'trainer', coalesce(trainer_name, 'Тренер')
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.unvrsl_manage_telegram_invite(p_actor uuid, p_action text, p_kind text DEFAULT NULL::text, p_token text DEFAULT NULL::text, p_tg_id bigint DEFAULT NULL::bigint, p_proof_hash text DEFAULT NULL::text, p_proof_expires timestamp with time zone DEFAULT NULL::timestamp with time zone, p_consent boolean DEFAULT false, p_invite_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare access text; r public.unvrsl_telegram_invites%rowtype; tok text; issuer_name text; existing_tg bigint; items jsonb;
begin
 if p_actor is null or not exists(select 1 from auth.users where id=p_actor and email_confirmed_at is not null and (banned_until is null or banned_until<=now())) then raise exception 'AUTH_REQUIRED'; end if;
 select access_kind into access from public.unvrsl_trainer_access where user_id=p_actor;
 if p_action='capabilities' then return jsonb_build_object('owner',coalesce(access='owner',false),'trainer',access is not null); end if;
 if p_action in ('issue','list','revoke') then
  if access is null then raise exception 'TRAINER_ACCESS_REQUIRED'; end if;
  if p_action='list' then
   select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into items from (
    select i.id,i.kind,i.created_at,i.expires_at,i.accepted_at,i.revoked_at,case when i.accepted_at is not null then coalesce(p.display_name,'Пользователь') end as accepted_name
    from public.unvrsl_telegram_invites i left join public.profiles p on p.id=i.accepted_by
    where i.issuer_id=p_actor order by i.created_at desc limit 50
   ) x;
   return jsonb_build_object('owner',access='owner','trainer',true,'items',items);
  end if;
  if p_action='revoke' then
   update public.unvrsl_telegram_invites set revoked_at=now() where id=p_invite_id and issuer_id=p_actor and accepted_at is null and revoked_at is null;
   if not found then raise exception 'INVITE_NOT_REVOCABLE'; end if;
   return jsonb_build_object('ok',true);
  end if;
  if p_kind not in ('client','trainer') or p_kind is null then raise exception 'INVALID_KIND'; end if;
  if p_kind='trainer' and access<>'owner' then raise exception 'OWNER_REQUIRED'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
  if (select count(*) from public.unvrsl_telegram_invites where issuer_id=p_actor and created_at>now()-interval '1 hour')>=30 then raise exception 'INVITE_RATE_LIMIT'; end if;
  tok:=(case when p_kind='trainer' then 'uft_' else 'ufc_' end)||encode(extensions.gen_random_bytes(24),'hex');
  insert into public.unvrsl_telegram_invites(token_hash,issuer_id,kind) values(encode(extensions.digest(tok,'sha256'),'hex'),p_actor,p_kind) returning * into r;
  return jsonb_build_object('token',tok,'id',r.id,'kind',r.kind,'expires_at',r.expires_at);
 end if;
 if p_action not in ('preview','accept') or p_token is null or p_token !~ '^uf[ct]_[0-9a-f]{48}$' then raise exception 'INVITE_INVALID'; end if;
 select * into r from public.unvrsl_telegram_invites where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') for update;
 if not found or r.revoked_at is not null or r.expires_at<=now() or (r.accepted_at is not null and r.accepted_by is distinct from p_actor) then raise exception 'INVITE_INVALID'; end if;
 if r.issuer_id=p_actor then raise exception 'OWN_INVITE'; end if;
 if not exists(select 1 from public.unvrsl_trainer_access a where a.user_id=r.issuer_id and (r.kind='client' or a.access_kind='owner')) then raise exception 'INVITE_INVALID'; end if;
 if r.kind='client' and exists (
    select 1 from public.trainer_clients tc
    where tc.trainer_id = r.issuer_id and tc.client_id = p_actor
      and tc.archived_at >= r.created_at
  ) then raise exception 'INVITE_INVALID'; end if;
 select display_name into issuer_name from public.profiles where id=r.issuer_id;
 if p_action='preview' then return jsonb_build_object('kind',r.kind,'issuer',coalesce(issuer_name,'Тренер'),'accepted',r.accepted_at is not null); end if;
 if p_consent is not true then raise exception 'CONSENT_REQUIRED'; end if;
 if p_tg_id is null or p_tg_id<=0 or p_proof_hash is null or p_proof_hash !~ '^[0-9a-f]{64}$' or p_proof_expires is null or p_proof_expires<=now() or p_proof_expires>now()+interval '6 minutes' then raise exception 'INVALID_TELEGRAM_PROOF'; end if;
 select telegram_id into existing_tg from public.unvrsl_telegram_links where user_id=p_actor for update;
 if existing_tg is not null and existing_tg<>p_tg_id then raise exception 'ALREADY_LINKED'; end if;
 if exists(select 1 from public.unvrsl_telegram_links where telegram_id=p_tg_id and user_id<>p_actor) then raise exception 'LINK_CONFLICT'; end if;
 if r.accepted_at is not null then
  if existing_tg is distinct from p_tg_id then raise exception 'ALREADY_ACCEPTED'; end if;
  return jsonb_build_object('ok',true,'kind',r.kind,'issuer',coalesce(issuer_name,'Тренер'),'already',true);
 end if;
 if r.kind='trainer' and access is not null then raise exception 'TRAINER_ALREADY_ACTIVE'; end if;
 if existing_tg is null then
  insert into public.unvrsl_telegram_replays(proof_hash,expires_at) values(p_proof_hash,p_proof_expires) on conflict do nothing;
  if not found then raise exception 'PROOF_USED'; end if;
  begin
   insert into public.unvrsl_telegram_links(user_id,telegram_id) values(p_actor,p_tg_id);
  exception when unique_violation then raise exception 'LINK_CONFLICT';
  end;
 end if;
 if r.kind='trainer' then
  insert into public.unvrsl_trainer_access(user_id,access_kind,approved_by) values(p_actor,'trainer',r.issuer_id);
  update public.profiles set role='trainer',updated_at=now() where id=p_actor;
  if not found then raise exception 'PROFILE_REQUIRED'; end if;
 else
  insert into public.trainer_clients(trainer_id,client_id,status) values(r.issuer_id,p_actor,'active')
  on conflict(trainer_id,client_id) do update set status='active'
    where trainer_clients.archived_at is null or trainer_clients.archived_at < r.created_at;
  if not found then raise exception 'INVITE_INVALID'; end if;
 end if;
 update public.unvrsl_telegram_invites set accepted_by=p_actor,accepted_at=now() where id=r.id;
 return jsonb_build_object('ok',true,'kind',r.kind,'issuer',coalesce(issuer_name,'Тренер'),'already',false);
end $function$;
