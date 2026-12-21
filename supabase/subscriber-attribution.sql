-- Optional: store where each subscriber came from (UTM tags and signup page).
-- Run once in the Supabase SQL editor. The site works without it; the API
-- falls back to a plain insert if these columns do not exist yet.
alter table public.subscribers add column if not exists utm_source text;
alter table public.subscribers add column if not exists utm_medium text;
alter table public.subscribers add column if not exists utm_campaign text;
alter table public.subscribers add column if not exists utm_content text;
alter table public.subscribers add column if not exists signup_page text;
