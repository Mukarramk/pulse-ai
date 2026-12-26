-- PulseAI: fresh story selection, richer story imagery and newsletter deduplication.
-- Review and apply only after the application changes have passed preview validation.

ALTER TABLE public.pulse_articles
  ADD COLUMN IF NOT EXISTS image_urls jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.pulse_takes
  ADD COLUMN IF NOT EXISTS image_urls jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.pulse_articles
  ADD COLUMN IF NOT EXISTS source_excerpt text,
  ADD COLUMN IF NOT EXISTS source_content_hash text,
  ADD COLUMN IF NOT EXISTS source_fetched_at timestamptz,
  ADD COLUMN IF NOT EXISTS verification_status text,
  ADD COLUMN IF NOT EXISTS verification_details jsonb,
  ADD COLUMN IF NOT EXISTS generation_model text;
ALTER TABLE public.pulse_articles
  ADD COLUMN IF NOT EXISTS source_fetch_method text,
  ADD COLUMN IF NOT EXISTS source_word_count integer;


DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'pulse_articles_image_urls_is_array'
      AND conrelid = 'public.pulse_articles'::regclass
  ) THEN
    ALTER TABLE public.pulse_articles
      ADD CONSTRAINT pulse_articles_image_urls_is_array
      CHECK (jsonb_typeof(image_urls) = 'array') NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'pulse_takes_image_urls_is_array'
      AND conrelid = 'public.pulse_takes'::regclass
  ) THEN
    ALTER TABLE public.pulse_takes
      ADD CONSTRAINT pulse_takes_image_urls_is_array
      CHECK (jsonb_typeof(image_urls) = 'array') NOT VALID;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.newsletter_story_history (
  article_id text PRIMARY KEY,
  article_title text NOT NULL,
  source text,
  source_url text,
  newsletter_date date NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  delivery_status text NOT NULL DEFAULT 'sent'
    CHECK (delivery_status IN ('sent', 'partial', 'legacy_suppressed')),
  delivered_count integer NOT NULL DEFAULT 0
    CHECK (delivered_count >= 0)
);

CREATE INDEX IF NOT EXISTS newsletter_story_history_sent_at_idx
  ON public.newsletter_story_history (sent_at DESC);

-- Historical sends were not tracked. Conservatively suppress all archive stories
-- generated in the preceding 30 days so the first post-migration edition cannot
-- accidentally repeat a story from the old newsletter cycle.
INSERT INTO public.newsletter_story_history (
  article_id, article_title, source, source_url,
  newsletter_date, sent_at, delivery_status, delivered_count
)
SELECT
  article_id,
  article_title,
  source,
  source_url,
  COALESCE(published_at, generated_at, now())::date,
  COALESCE(generated_at, created_at, now()),
  'legacy_suppressed',
  0
FROM public.pulse_articles
WHERE generated_at >= now() - interval '30 days'
ON CONFLICT (article_id) DO NOTHING;

ALTER TABLE public.newsletter_story_history ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.newsletter_story_history FROM anon, authenticated;
GRANT ALL ON TABLE public.newsletter_story_history TO service_role;

COMMENT ON TABLE public.newsletter_story_history IS
  'Permanent story-level record of PulseAI newsletter editions; prevents an article from being sent again.';
COMMENT ON COLUMN public.pulse_articles.image_urls IS
  'Up to three publisher-declared image URLs; image_url remains the compatibility hero image.';
COMMENT ON COLUMN public.pulse_takes.image_urls IS
  'Publisher-declared image URLs for the current category pulse.';
