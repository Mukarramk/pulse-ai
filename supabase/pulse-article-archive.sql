-- PulseAI permanent curated-story archive.
-- Run in the Supabase SQL editor after reviewing this file. Safe to re-run.
-- The application accesses this table only from server-side code using the service-role key.

create table if not exists public.pulse_articles (
  article_id text primary key,
  article_title text not null,
  source text not null,
  source_url text not null,
  category text not null check (category in ('Models', 'Tools', 'Money', 'Policy')),
  story text,
  take_email text,
  image_url text,
  published_at timestamptz,
  generated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists pulse_articles_category_generated_idx
  on public.pulse_articles (category, generated_at desc);
create index if not exists pulse_articles_generated_idx
  on public.pulse_articles (generated_at desc);

-- Preserve the latest four stories so existing newsletter URLs have a permanent destination.
-- Older rows will be upgraded to full two-paragraph stories as the generation process runs.
insert into public.pulse_articles (
  article_id, article_title, source, source_url, category, take_email,
  image_url, generated_at, published_at
)
select
  article_id, article_title, coalesce(source, 'Original publisher'),
  article_link, category, coalesce(take_email, take),
  image_url, coalesce(generated_at, now()), coalesce(generated_at, now())
from public.pulse_takes
where article_id is not null and article_link is not null
on conflict (article_id) do nothing;

alter table public.pulse_articles enable row level security;
revoke all on public.pulse_articles from anon, authenticated;
grant all on public.pulse_articles to service_role;

-- Verify: rowsecurity should be true and no public policies should be listed.
select tablename, rowsecurity
from pg_tables
where schemaname = 'public' and tablename = 'pulse_articles';

select *
from pg_policies
where schemaname = 'public' and tablename = 'pulse_articles';
