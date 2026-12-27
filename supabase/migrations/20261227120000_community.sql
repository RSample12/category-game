-- The community (server/pool.js): categories shared with everyone. Only the "people" function reads or writes these.
create table public.pool (
  code text primary key check (code ~ '^[a-z0-9]{10}$'),
  uid text not null references public.people (uid) on delete cascade,
  own text not null,
  v integer not null default 1,
  live jsonb, -- what everyone sees
  next jsonb, -- being checked, or refused
  state text check (state in ('checking', 'no')),
  why jsonb,
  find text not null default '', -- the name and cards, to search in
  same text not null default '', -- the cards in order, to spot copies
  saves integer not null default 0,
  hidden boolean not null default false,
  down boolean not null default false,
  created_at timestamptz not null default now(),
  live_at timestamptz,
  unique (uid, own)
);
create index on public.pool (live_at desc) where live is not null and not hidden and not down;
create index on public.pool (saves desc, live_at desc) where live is not null and not hidden and not down;
create index on public.pool (md5(same)) where live is not null;
create index on public.pool (created_at) where state = 'checking';
-- Who saved what, by a scrambled address (server/limits.js), so one person counts once.
create table public.pool_saves (
  code text not null references public.pool (code) on delete cascade,
  who text not null,
  primary key (code, who)
);
create table public.pool_reports (
  code text not null references public.pool (code) on delete cascade,
  who text not null,
  reason text not null,
  created_at timestamptz not null default now(),
  primary key (code, who)
);
create table public.settings (
  key text primary key,
  value jsonb not null
);

create function public.pool_save(c text, w text, keep boolean) returns void
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.pool where code = c for update; -- one at a time, so the count is right
  if not found then return; end if;
  if keep then insert into public.pool_saves (code, who) values (c, w) on conflict do nothing;
  else delete from public.pool_saves where code = c and who = w;
  end if;
  update public.pool set saves = (select count(*) from public.pool_saves where code = c) where code = c;
end;
$$;
create function public.pool_copied(s text, c text) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.pool where md5(same) = md5(s) and same = s and live is not null and code <> c);
$$;

alter table public.pool enable row level security;
alter table public.pool_saves enable row level security;
alter table public.pool_reports enable row level security;
alter table public.settings enable row level security;
revoke all on public.pool, public.pool_saves, public.pool_reports, public.settings from anon, authenticated;
revoke all on function public.pool_save(text, text, boolean), public.pool_copied(text, text) from public, anon, authenticated;
grant select, insert, update, delete on public.pool, public.pool_saves, public.pool_reports, public.settings to service_role;
grant execute on function public.pool_save(text, text, boolean), public.pool_copied(text, text) to service_role;
