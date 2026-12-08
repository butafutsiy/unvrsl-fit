create table public.trainer_client_directory (
  trainer_id uuid not null,
  client_id uuid not null,
  label text check (char_length(label) between 1 and 80),
  telegram_handle text check (telegram_handle ~ '^[A-Za-z0-9_]{5,32}$'),
  archived_name text,
  primary key (trainer_id, client_id),
  foreign key (trainer_id, client_id)
    references public.trainer_clients (trainer_id, client_id) on delete cascade
);

alter table public.trainer_client_directory enable row level security;
revoke all on table public.trainer_client_directory from public, anon, authenticated;
grant select, insert, update on table public.trainer_client_directory to authenticated;
create policy "Trainer manages own directory" on public.trainer_client_directory
for all to authenticated
using (trainer_id = (select auth.uid()))
with check (trainer_id = (select auth.uid()));

-- Retain a roster name for old archives without reopening client profile access.
insert into public.trainer_client_directory (trainer_id, client_id, archived_name)
select tc.trainer_id, tc.client_id, p.display_name
from public.trainer_clients tc
join public.profiles p on p.id = tc.client_id
where tc.status = 'archived';

create function unvrsl_tg_private.capture_archived_client_name()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  insert into public.trainer_client_directory (trainer_id, client_id, archived_name)
  select old.trainer_id, old.client_id, p.display_name
  from public.profiles p where p.id = old.client_id and p.display_name is not null
  on conflict (trainer_id, client_id) do update set archived_name = excluded.archived_name;
  return new;
end;
$$;

create trigger unvrsl_capture_archived_client_name
before update of status on public.trainer_clients
for each row when (old.status <> 'archived' and new.status = 'archived')
execute function unvrsl_tg_private.capture_archived_client_name();

create function public.unvrsl_trainer_online_directory(p_archived boolean default false)
returns table (
  client_id uuid, profile_name text, label text, telegram_handle text,
  intake_id uuid, intake_status text, has_program boolean, archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  select tc.client_id,
    case when tc.status = 'archived' then d.archived_name else p.display_name end,
    d.label, d.telegram_handle, i.id, i.status,
    exists (
      select 1 from public.plan_assignments a
      where a.trainer_id = tc.trainer_id and a.client_id = tc.client_id and a.status = 'active'
    ),
    tc.archived_at
  from public.trainer_clients tc
  left join public.profiles p on p.id = tc.client_id and tc.status <> 'archived'
  left join public.trainer_client_directory d using (trainer_id, client_id)
  left join public.unvrsl_client_intakes i on i.trainer_id = tc.trainer_id and i.client_id = tc.client_id
  where tc.trainer_id = (select auth.uid()) and (tc.status = 'archived') = p_archived
  order by case when p_archived then tc.archived_at end desc nulls last, tc.created_at desc
$$;

revoke all on function public.unvrsl_trainer_online_directory(boolean) from public, anon;
grant execute on function public.unvrsl_trainer_online_directory(boolean) to authenticated;
