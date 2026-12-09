-- Server-only, explicitly queued pilot notifications for offline clients.
create table if not exists public.offline_notification_pilot (
 id uuid primary key default gen_random_uuid(),
 link_id uuid not null references public.offline_progress_view_links(id) on delete cascade,
 telegram_id bigint not null,
 kind text not null check (kind in ('before','after','inactivity')),
 due_at timestamptz not null,
 expires_at timestamptz not null,
 session_start timestamptz,
 status text not null default 'pending' check(status in ('pending','claimed','sent','skipped','failed')),
 finished_at timestamptz,
 created_at timestamptz not null default now(),
 unique(link_id,kind,due_at),
 check(expires_at>due_at),
 check((kind='inactivity' and session_start is null) or (kind in ('before','after') and session_start is not null))
);
alter table public.offline_notification_pilot enable row level security;
revoke all on public.offline_notification_pilot from public, anon, authenticated;
grant select,insert,update,delete on public.offline_notification_pilot to service_role;
create index if not exists offline_notification_pilot_pending_idx on public.offline_notification_pilot(due_at) where status='pending';
