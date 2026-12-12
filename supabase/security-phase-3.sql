-- Security phase 3 — ALREADY APPLIED to the live "Pulseai" project (migration
-- security_phase3_lockdown_and_shared_rate_limits). Kept here so the repo documents the live state
-- and a fresh project can be brought to the same state. Safe to re-run.

-- 1. Deny-all: the app uses only the service-role key. No public policies, no anon/authenticated grants.
drop policy if exists "Public read access" on public.pulse_takes;
drop policy if exists "Public signup (non-premium only)" on public.subscribers;
alter table public.subscribers enable row level security;
alter table public.pulse_takes enable row level security;
revoke all on public.subscribers from anon, authenticated;
revoke all on public.pulse_takes from anon, authenticated;

-- 2. Shared rate limiter used by lib/auth.js rateLimitShared()
create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

create or replace function public.rate_limit_hit(p_key text, p_window_seconds int, p_max int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare v_hits int;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update
    set hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;
  return v_hits <= p_max;
end $$;
revoke all on function public.rate_limit_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, int, int) to service_role;
