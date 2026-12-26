-- One row per open room. Only the "rooms" function reads or writes it: a room holds both secrets,
-- so nobody can reach this table from a phone.
create table public.rooms (
  code text primary key check (code ~ '^[A-Z]{4}$'),
  v integer not null default 1,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index rooms_updated_at on public.rooms (updated_at);
alter table public.rooms enable row level security;
revoke all on public.rooms from anon, authenticated;
grant select, insert, update, delete on public.rooms to service_role;
