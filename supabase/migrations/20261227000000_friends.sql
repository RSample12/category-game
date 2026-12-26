-- Friends (server/friends.js). Only the "people" function reads or writes these.
create table public.invites (
  uid text primary key references public.people (uid) on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9]{10}$')
);
-- One row each way. `key` is what the phone knows a friend by.
create table public.friends (
  uid text not null references public.people (uid) on delete cascade,
  friend text not null references public.people (uid) on delete cascade,
  key uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  primary key (uid, friend),
  check (uid <> friend)
);
create index on public.friends (friend);
create table public.blocks (
  uid text not null references public.people (uid) on delete cascade,
  blocked text not null references public.people (uid) on delete cascade,
  primary key (uid, blocked)
);
create index on public.blocks (blocked);
-- Categories sent to somebody who hasn't looked yet.
create table public.sends (
  uid text not null references public.people (uid) on delete cascade,
  sender text not null references public.people (uid) on delete cascade,
  code text not null references public.links (code) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (uid, code)
);
create index on public.sends (sender);
create index on public.sends (code);
alter table public.invites enable row level security;
alter table public.friends enable row level security;
alter table public.blocks enable row level security;
alter table public.sends enable row level security;
revoke all on public.invites, public.friends, public.blocks, public.sends from anon, authenticated;
grant select, insert, update, delete on public.invites, public.friends, public.blocks, public.sends to service_role;
