-- PulseAI: durable newsletter editions and recipient-level delivery recovery.
-- This migration is additive. Review and apply separately; it is not run by the application.

CREATE TABLE IF NOT EXISTS public.newsletter_editions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_date date NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'sending'
    CHECK (status IN ('sending', 'partial', 'completed', 'failed')),
  story_ids text[] NOT NULL DEFAULT '{}',
  selected_stories jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(selected_stories) = 'array'),
  lease_token uuid,
  lease_expires_at timestamptz,
  attempt_count integer NOT NULL DEFAULT 1 CHECK (attempt_count > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.newsletter_deliveries (
  edition_id uuid NOT NULL REFERENCES public.newsletter_editions(id) ON DELETE CASCADE,
  recipient_email text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sending', 'accepted', 'delivered', 'delayed', 'bounced', 'complained', 'failed', 'unknown', 'skipped')),
  provider_message_id text,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  lease_expires_at timestamptz,
  last_error text,
  accepted_at timestamptz,
  delivered_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (edition_id, recipient_email)
);

CREATE INDEX IF NOT EXISTS newsletter_deliveries_status_idx
  ON public.newsletter_deliveries (edition_id, status, updated_at);
CREATE INDEX IF NOT EXISTS newsletter_deliveries_provider_id_idx
  ON public.newsletter_deliveries (provider_message_id)
  WHERE provider_message_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS newsletter_deliveries_delivery_token_uidx
  ON public.newsletter_deliveries (delivery_token);

ALTER TABLE public.newsletter_story_history
  ADD COLUMN IF NOT EXISTS edition_id uuid REFERENCES public.newsletter_editions(id);
ALTER TABLE public.newsletter_story_history
  ADD COLUMN IF NOT EXISTS accepted_count integer NOT NULL DEFAULT 0 CHECK (accepted_count >= 0);

CREATE TABLE IF NOT EXISTS public.resend_webhook_events (
  event_id text PRIMARY KEY,
  event_type text NOT NULL,
  provider_message_id text,
  delivery_token uuid,
  received_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.newsletter_editions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resend_webhook_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.newsletter_editions, public.newsletter_deliveries, public.resend_webhook_events FROM anon, authenticated;
GRANT ALL ON TABLE public.newsletter_editions, public.newsletter_deliveries, public.resend_webhook_events TO service_role;
GRANT ALL ON TABLE public.newsletter_story_history TO service_role;

CREATE OR REPLACE FUNCTION public.reserve_newsletter_edition(
  p_edition_date date,
  p_story_ids text[],
  p_selected_stories jsonb,
  p_lease_token uuid,
  p_lease_seconds integer DEFAULT 90
)
RETURNS SETOF public.newsletter_editions
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.newsletter_editions (
    edition_date, story_ids, selected_stories, lease_token, lease_expires_at
  )
  VALUES (
    p_edition_date,
    COALESCE(p_story_ids, '{}'),
    COALESCE(p_selected_stories, '[]'::jsonb),
    p_lease_token,
    now() + make_interval(secs => GREATEST(30, LEAST(p_lease_seconds, 300)))
  )
  ON CONFLICT (edition_date) DO UPDATE
    SET lease_token = EXCLUDED.lease_token,
        lease_expires_at = EXCLUDED.lease_expires_at,
        status = 'sending',
        attempt_count = public.newsletter_editions.attempt_count + 1,
        updated_at = now()
    WHERE public.newsletter_editions.status <> 'completed'
      AND (
        public.newsletter_editions.lease_expires_at IS NULL
        OR public.newsletter_editions.lease_expires_at <= now()
      )
  RETURNING *;
$$;

CREATE OR REPLACE FUNCTION public.claim_newsletter_deliveries(
  p_edition_id uuid,
  p_limit integer DEFAULT 10,
  p_lease_seconds integer DEFAULT 90
)
RETURNS SETOF public.newsletter_deliveries
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- A process that disappeared while sending has an ambiguous provider outcome.
  -- Do not resend automatically; require provider-event reconciliation.
  UPDATE public.newsletter_deliveries
     SET status = 'unknown',
         lease_expires_at = NULL,
         last_error = COALESCE(last_error, 'Execution lease expired; provider outcome requires reconciliation'),
         updated_at = now()
   WHERE edition_id = p_edition_id
     AND status = 'sending'
     AND lease_expires_at <= now();

  RETURN QUERY
  WITH picked AS (
    SELECT edition_id, recipient_email
      FROM public.newsletter_deliveries
     WHERE edition_id = p_edition_id
       AND status IN ('pending', 'failed')
       AND attempts < 3
     ORDER BY recipient_email
     FOR UPDATE SKIP LOCKED
     LIMIT GREATEST(1, LEAST(p_limit, 100))
  )
  UPDATE public.newsletter_deliveries AS d
     SET status = 'sending',
         attempts = d.attempts + 1,
         lease_expires_at = now() + make_interval(secs => GREATEST(30, LEAST(p_lease_seconds, 300))),
         last_error = NULL,
         updated_at = now()
    FROM picked
   WHERE d.edition_id = picked.edition_id
     AND d.recipient_email = picked.recipient_email
  RETURNING d.*;
END;
$$;

CREATE OR REPLACE FUNCTION public.finish_newsletter_edition(
  p_edition_id uuid,
  p_lease_token uuid,
  p_status text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_status NOT IN ('partial', 'completed', 'failed') THEN
    RAISE EXCEPTION 'Invalid newsletter edition status';
  END IF;
  UPDATE public.newsletter_editions
     SET status = p_status,
         lease_token = NULL,
         lease_expires_at = NULL,
         updated_at = now(),
         completed_at = CASE WHEN p_status = 'completed' THEN now() ELSE completed_at END
   WHERE id = p_edition_id
     AND lease_token = p_lease_token;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_newsletter_edition(date, text[], jsonb, uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_newsletter_deliveries(uuid, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finish_newsletter_edition(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_newsletter_edition(date, text[], jsonb, uuid, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_newsletter_deliveries(uuid, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.finish_newsletter_edition(uuid, uuid, text) TO service_role;

COMMENT ON TABLE public.newsletter_editions IS
  'One immutable story selection per local newsletter date, with an atomic lease for overlapping cron protection.';
COMMENT ON TABLE public.newsletter_deliveries IS
  'Recipient-level newsletter provider state. Accepted is distinct from delivered; unknown outcomes are never blindly retried.';
COMMENT ON TABLE public.resend_webhook_events IS
  'Idempotency ledger for verified Resend webhook events.';

CREATE OR REPLACE FUNCTION public.apply_resend_webhook_event(
  p_event_id text,
  p_event_type text,
  p_provider_message_id text,
  p_status text,
  p_event_at timestamptz DEFAULT now()
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inserted_rows integer;
BEGIN
  INSERT INTO public.resend_webhook_events (event_id, event_type, provider_message_id)
  VALUES (p_event_id, p_event_type, p_provider_message_id)
  ON CONFLICT (event_id) DO NOTHING;
  GET DIAGNOSTICS inserted_rows = ROW_COUNT;
  IF inserted_rows = 0 THEN RETURN false; END IF;

  IF p_provider_message_id IS NOT NULL AND p_status IS NOT NULL THEN
    UPDATE public.newsletter_deliveries
       SET status = CASE
         WHEN status = 'complained' THEN 'complained'
         WHEN status = 'bounced' AND p_status NOT IN ('delivered') THEN 'bounced'
         WHEN p_status = 'complained' THEN 'complained'
         WHEN p_status = 'bounced' THEN 'bounced'
         WHEN status = 'delivered' THEN 'delivered'
         WHEN p_status = 'delivered' THEN 'delivered'
         WHEN p_status = 'delayed' THEN 'delayed'
         WHEN p_status = 'accepted' AND status = 'pending' THEN 'accepted'
         ELSE status
       END,
       delivered_at = CASE WHEN p_status = 'delivered' THEN COALESCE(delivered_at, p_event_at) ELSE delivered_at END,
       updated_at = now()
     WHERE provider_message_id = p_provider_message_id;
  END IF;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_resend_webhook_event(text, text, text, text, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_resend_webhook_event(text, text, text, text, timestamptz) TO service_role;

-- Ensure provider message IDs map to exactly one recipient row.
CREATE UNIQUE INDEX IF NOT EXISTS newsletter_deliveries_provider_id_uidx
  ON public.newsletter_deliveries (provider_message_id)
  WHERE provider_message_id IS NOT NULL;

-- Idempotently reconcile signed provider events and maintain true delivery counts.
CREATE OR REPLACE FUNCTION public.apply_resend_webhook_event(
  p_event_id text,
  p_event_type text,
  p_provider_message_id text,
  p_status text,
  p_event_at timestamptz DEFAULT now()
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inserted_rows integer;
  affected_edition uuid;
BEGIN
  INSERT INTO public.resend_webhook_events (event_id, event_type, provider_message_id)
  VALUES (p_event_id, p_event_type, p_provider_message_id)
  ON CONFLICT (event_id) DO NOTHING;
  GET DIAGNOSTICS inserted_rows = ROW_COUNT;
  IF inserted_rows = 0 THEN RETURN false; END IF;

  IF p_provider_message_id IS NOT NULL AND p_status IS NOT NULL THEN
    UPDATE public.newsletter_deliveries
       SET status = CASE
         WHEN status = 'complained' THEN 'complained'
         WHEN status = 'bounced' THEN 'bounced'
         WHEN p_status = 'complained' THEN 'complained'
         WHEN p_status = 'bounced' THEN 'bounced'
         WHEN p_status = 'delivered' THEN 'delivered'
         WHEN status = 'delivered' THEN 'delivered'
         WHEN p_status = 'delayed' THEN 'delayed'
         WHEN p_status = 'accepted' AND status IN ('pending', 'sending', 'failed', 'unknown', 'skipped') THEN 'accepted'
         WHEN p_status = 'failed' AND status IN ('pending', 'sending', 'accepted', 'unknown') THEN 'failed'
         ELSE status
       END,
       delivered_at = CASE WHEN p_status = 'delivered' THEN COALESCE(delivered_at, p_event_at) ELSE delivered_at END,
       updated_at = now()
     WHERE provider_message_id = p_provider_message_id
     RETURNING edition_id INTO affected_edition;

    IF affected_edition IS NOT NULL THEN
      UPDATE public.newsletter_editions SET status = 'partial', updated_at = now()
       WHERE id = affected_edition AND status = 'failed';
      UPDATE public.newsletter_story_history h
         SET delivered_count = (
               SELECT count(*)::integer FROM public.newsletter_deliveries d
                WHERE d.edition_id = affected_edition AND d.status = 'delivered'
             ),
             accepted_count = (
               SELECT count(*)::integer FROM public.newsletter_deliveries d
                WHERE d.edition_id = affected_edition
                  AND d.status IN ('accepted', 'delivered', 'delayed', 'bounced', 'complained')
             )
       WHERE h.edition_id = affected_edition;
    END IF;
  END IF;
  RETURN true;
END;
$$;

-- Keep the schema aligned with the sender's explicit unsubscribe outcome and metrics.
ALTER TABLE public.newsletter_deliveries
  DROP CONSTRAINT IF EXISTS newsletter_deliveries_status_check;
ALTER TABLE public.newsletter_deliveries
  ADD CONSTRAINT newsletter_deliveries_status_check
  CHECK (status IN ('pending', 'sending', 'accepted', 'delivered', 'delayed', 'bounced', 'complained', 'failed', 'unknown', 'skipped'));
ALTER TABLE public.newsletter_story_history
  ADD COLUMN IF NOT EXISTS accepted_count integer NOT NULL DEFAULT 0 CHECK (accepted_count >= 0);

ALTER TABLE public.newsletter_deliveries
  ADD COLUMN IF NOT EXISTS delivery_token uuid DEFAULT gen_random_uuid();
ALTER TABLE public.newsletter_deliveries
  ALTER COLUMN delivery_token SET NOT NULL;
ALTER TABLE public.resend_webhook_events
  ADD COLUMN IF NOT EXISTS delivery_token uuid;

CREATE OR REPLACE FUNCTION public.apply_resend_webhook_event(
  p_event_id text,
  p_event_type text,
  p_provider_message_id text,
  p_status text,
  p_event_at timestamptz DEFAULT now(),
  p_delivery_token uuid DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inserted_rows integer;
  affected_edition uuid;
BEGIN
  INSERT INTO public.resend_webhook_events (event_id, event_type, provider_message_id, delivery_token)
  VALUES (p_event_id, p_event_type, p_provider_message_id, p_delivery_token)
  ON CONFLICT (event_id) DO NOTHING;
  GET DIAGNOSTICS inserted_rows = ROW_COUNT;
  IF inserted_rows = 0 THEN RETURN false; END IF;

  IF (p_provider_message_id IS NOT NULL OR p_delivery_token IS NOT NULL) AND p_status IS NOT NULL THEN
    UPDATE public.newsletter_deliveries
       SET status = CASE
         WHEN status = 'complained' THEN 'complained'
         WHEN status = 'bounced' THEN 'bounced'
         WHEN p_status = 'complained' THEN 'complained'
         WHEN p_status = 'bounced' THEN 'bounced'
         WHEN p_status = 'delivered' THEN 'delivered'
         WHEN status = 'delivered' THEN 'delivered'
         WHEN p_status = 'delayed' THEN 'delayed'
         WHEN p_status = 'accepted' AND status IN ('pending', 'sending', 'failed', 'unknown') THEN 'accepted'
         WHEN p_status = 'failed' AND status IN ('pending', 'sending', 'accepted', 'unknown') THEN 'failed'
         ELSE status
       END,
       provider_message_id = COALESCE(provider_message_id, p_provider_message_id),
       delivered_at = CASE WHEN p_status = 'delivered' THEN COALESCE(delivered_at, p_event_at) ELSE delivered_at END,
       lease_expires_at = NULL,
       updated_at = now()
     WHERE (p_delivery_token IS NOT NULL AND delivery_token = p_delivery_token)
        OR (p_delivery_token IS NULL AND p_provider_message_id IS NOT NULL AND provider_message_id = p_provider_message_id)
     RETURNING edition_id INTO affected_edition;

    IF affected_edition IS NOT NULL THEN
      UPDATE public.newsletter_story_history h
         SET delivered_count = (
               SELECT count(*)::integer FROM public.newsletter_deliveries d
                WHERE d.edition_id = affected_edition AND d.status = 'delivered'
             ),
             accepted_count = (
               SELECT count(*)::integer FROM public.newsletter_deliveries d
                WHERE d.edition_id = affected_edition
                  AND d.status IN ('accepted', 'delivered', 'delayed', 'bounced', 'complained')
             )
       WHERE h.edition_id = affected_edition;
    END IF;
  END IF;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_resend_webhook_event(text, text, text, text, timestamptz, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_resend_webhook_event(text, text, text, text, timestamptz, uuid) TO service_role;
