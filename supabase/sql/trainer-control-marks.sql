create table if not exists public.trainer_control_marks (
 trainer_id uuid not null references public.profiles(id) on delete cascade,
 client_id uuid not null references public.profiles(id) on delete cascade,
 event_key text not null check (length(event_key) between 38 and 700),
 status text not null check (status in ('open','done','snoozed')),
 snoozed_until timestamptz,
 updated_at timestamptz not null default now(),
 primary key (trainer_id,event_key),
 check (split_part(event_key,'|',1)=client_id::text),
 check ((status='snoozed')=(snoozed_until is not null))
);
alter table public.trainer_control_marks enable row level security;
revoke all on public.trainer_control_marks from public,anon,authenticated;
grant select,insert,update on public.trainer_control_marks to authenticated;
grant select,insert,update,delete on public.trainer_control_marks to service_role;
create policy trainer_control_marks_select on public.trainer_control_marks for select to authenticated using (trainer_id=(select auth.uid()) and exists(select 1 from public.trainer_clients t where t.trainer_id=(select auth.uid()) and t.client_id=trainer_control_marks.client_id and t.status='active'));
create policy trainer_control_marks_insert on public.trainer_control_marks for insert to authenticated with check (trainer_id=(select auth.uid()) and exists(select 1 from public.trainer_clients t where t.trainer_id=(select auth.uid()) and t.client_id=trainer_control_marks.client_id and t.status='active'));
create policy trainer_control_marks_update on public.trainer_control_marks for update to authenticated using (trainer_id=(select auth.uid()) and exists(select 1 from public.trainer_clients t where t.trainer_id=(select auth.uid()) and t.client_id=trainer_control_marks.client_id and t.status='active')) with check (trainer_id=(select auth.uid()) and exists(select 1 from public.trainer_clients t where t.trainer_id=(select auth.uid()) and t.client_id=trainer_control_marks.client_id and t.status='active'));
