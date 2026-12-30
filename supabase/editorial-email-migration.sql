-- Monthly editorial email delivery ledger.
-- Apply manually in the Supabase SQL Editor before enabling the GitHub workflow.
-- The unique key prevents a second send record for the same edition and recipient.
create table if not exists public.pulse_editorial_email_sends (
  editorial_slug text not null,
  email text not null,
  status text not null default 'queued'
    check (status in ('queued', 'sending', 'sent', 'failed', 'skipped')),
  resend_id text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (editorial_slug, email)
);

alter table public.pulse_editorial_email_sends enable row level security;
-- No anon/authenticated policies. Access is server-side only via service role.
revoke all on table public.pulse_editorial_email_sends from anon, authenticated;
grant select, insert, update on table public.pulse_editorial_email_sends to service_role;

-- Verify: expect row_security=true and zero public policies.
select tablename, rowsecurity
from pg_tables
where schemaname = 'public' and tablename = 'pulse_editorial_email_sends';

select *
from pg_policies
where schemaname = 'public' and tablename = 'pulse_editorial_email_sends';
