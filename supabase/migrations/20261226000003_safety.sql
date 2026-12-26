-- Counting how often a connection asks (server/limits.js), and reports about links (server/people.js).
-- Only the deployed functions read or write these. No addresses are kept, only a code made from one.
create table public.hits (
  key text primary key,
  n integer not null,
  until timestamptz not null
);
create function public.hit(k text, secs integer) returns integer
language sql set search_path = '' as $$
  insert into public.hits as h (key, n, until) values (k, 1, now() + make_interval(secs => secs))
  on conflict (key) do update set
    n = case when h.until < now() then 1 else h.n + 1 end,
    until = case when h.until < now() then excluded.until else h.until end
  returning n;
$$;

alter table public.links add column down boolean not null default false;
create table public.reports (
  code text not null references public.links (code) on delete cascade,
  who text not null,
  reason text not null,
  own jsonb not null, -- the category as it was when reported
  created_at timestamptz not null default now(),
  primary key (code, who)
);

alter table public.hits enable row level security;
alter table public.reports enable row level security;
revoke all on public.hits, public.reports from anon, authenticated;
revoke all on function public.hit(text, integer) from public, anon, authenticated;
grant select, insert, update, delete on public.hits, public.reports to service_role;
grant execute on function public.hit(text, integer) to service_role;
-- The privacy page promises this.
select cron.schedule('sweep-hits', '37 * * * *', $$delete from public.hits where until < now()$$);
