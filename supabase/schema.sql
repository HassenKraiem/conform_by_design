-- Conforme by Design — audience measurement storage (Supabase, EU region).
-- One row = one page view: which page, which minute. No IP, no user agent, no identifier.
-- Re-runnable.

create table if not exists public.hits (
  id bigint generated always as identity primary key,
  path text not null check (char_length(path) <= 64),
  created_at timestamptz not null default date_trunc('minute', now())
);
create index if not exists hits_created_at_idx on public.hits (created_at desc);

-- Per-page aggregates ("today" = calendar day in Paris).
create or replace view public.hit_stats as
select
  path,
  count(*) filter (where created_at >= (date_trunc('day', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris')) as today,
  count(*) filter (where created_at >= now() - interval '7 days') as last_7_days,
  count(*) as total
from public.hits
group by path;

-- Lock everything: only the server (secret key, used by /api/hit and /api/stats on Vercel) can read or write.
alter table public.hits enable row level security;
revoke all on public.hits from anon, authenticated;
revoke all on public.hit_stats from anon, authenticated;

-- Safety net for retention (the API also purges on every insert): delete rows older than 13 months.
create or replace function public.purge_old_hits() returns void language sql as $$
  delete from public.hits where created_at < now() - interval '13 months';
$$;
revoke all on function public.purge_old_hits() from anon, authenticated, public;
