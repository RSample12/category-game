-- Accounts and links to categories. Only the "people" function reads or writes these.
-- uid is the id Firebase Authentication gives a person. No email and no real name are kept here.
create table public.people (
  uid text primary key check (length(uid) between 1 and 128),
  v integer not null default 1,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table public.links (
  code text primary key check (code ~ '^[a-z0-9]{10}$'),
  uid text not null references public.people (uid) on delete cascade,
  own text not null,
  created_at timestamptz not null default now(),
  unique (uid, own)
);
alter table public.people enable row level security;
alter table public.links enable row level security;
revoke all on public.people, public.links from anon, authenticated;
grant select, insert, update, delete on public.people, public.links to service_role;
