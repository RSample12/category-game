-- How many games are played (server/counts.js). One number per day (UTC) and kind of game, nothing about who.
create table public.counts (
  day date not null default (now() at time zone 'utc')::date,
  test boolean not null, -- test versions and our own checks
  event text not null, -- started, rematch, finished
  online boolean not null,
  players smallint not null,
  mode text not null,
  category text not null,
  n integer not null default 1,
  primary key (day, test, event, online, players, mode, category)
);
create function public.count_game(test boolean, event text, online boolean, players smallint, mode text, category text) returns void
language sql set search_path = '' as $$
  insert into public.counts as c (test, event, online, players, mode, category)
  values ($1, $2, $3, $4, $5, $6)
  on conflict (day, test, event, online, players, mode, category) do update set n = c.n + 1;
$$;

alter table public.counts enable row level security;
revoke all on public.counts from anon, authenticated;
revoke all on function public.count_game(boolean, text, boolean, smallint, text, text) from public, anon, authenticated;
grant select, insert, update on public.counts to service_role;
grant execute on function public.count_game(boolean, text, boolean, smallint, text, text) to service_role;
