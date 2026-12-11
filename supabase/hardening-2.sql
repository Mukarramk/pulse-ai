-- Hardening round 2: single-use sign-in links and webhook de-duplication / ordering.
-- Already applied to the live PulseAI project; safe to run again.
create table if not exists public.used_login_tokens (jti text primary key, used_at timestamptz not null default now());
create table if not exists public.razorpay_events (event_id text primary key, received_at timestamptz not null default now());
alter table public.subscribers add column if not exists premium_event_at timestamptz;
alter table public.used_login_tokens enable row level security;
alter table public.razorpay_events enable row level security;
revoke all on public.used_login_tokens from anon, authenticated;
revoke all on public.razorpay_events from anon, authenticated;
