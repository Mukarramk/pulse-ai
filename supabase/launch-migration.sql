-- PulseAI launch migration. Run once in the Supabase SQL editor, then re-run the "Verify" block at the bottom.
-- Safe to run more than once.

-- 1. Columns the app relies on --------------------------------------------------------------
alter table public.subscribers add column if not exists is_premium boolean not null default false;
alter table public.subscribers add column if not exists razorpay_subscription_id text;
-- Double opt-in: only rows with confirmed_at set receive the newsletter. (Already applied on the live project; existing subscribers were backfilled.)
alter table public.subscribers add column if not exists confirmed_at timestamptz;

-- The webhook upserts on email, which needs a unique constraint (the app already treats
-- duplicate emails as error code 23505, so this usually exists already).
create unique index if not exists subscribers_email_key on public.subscribers (lower(email));
-- NOTE: the webhook upserts with onConflict: 'email'. If you have only the lower(email) index and
-- not a plain unique constraint on "email", also run:
--   alter table public.subscribers add constraint subscribers_email_unique unique (email);

-- 2. Lock the tables down ---------------------------------------------------------------------
-- Every database call in the app now runs on the server with the service-role key, which bypasses
-- RLS. So the public anon key needs NO access to these tables. Enable RLS and add no policies.
alter table public.subscribers enable row level security;
alter table public.pulse_takes enable row level security;

-- Remove any old policies that let the anon/authenticated roles read or write.
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public' and tablename in ('subscribers', 'pulse_takes')
  loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- 3. Verify (read the results; do not skip) -----------------------------------------------------
-- Expect rowsecurity = true for both tables, and zero rows from pg_policies.
select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename in ('subscribers', 'pulse_takes');
select * from pg_policies where schemaname = 'public' and tablename in ('subscribers', 'pulse_takes');
