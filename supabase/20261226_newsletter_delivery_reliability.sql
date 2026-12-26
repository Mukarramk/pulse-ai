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
  delivery_token uuid NOT NULL DEFAULT gen_random_uuid(),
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

ALTER TABLE public.newsletter_deliveries
  ADD COLUMN IF NOT EXISTS delivery_token uuid DEFAULT gen_random_uuid();
ALTER TABLE public.newsletter_deliveries
  ALTER COLUMN delivery_token SET NOT NULL;

CREATE INDEX IF NOT EXISTS newsletter_deliveries_status_idx
  ON public.newsletter_deliveries (edition_id, status, updated_at);
CREATE UNIQUE INDEX IF NOT EXISTS newsletter_deliveries_provider_id_uidx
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
  processing_status text NOT NULL DEFAULT 'unmatched' CHECK (processing_status IN ('unmatched', 'matched', 'ignored')),
  matched_at timestamptz,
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
SET search_path = pg_catalog, public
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

DROP FUNCTION IF EXISTS public.claim_newsletter_deliveries(uuid, integer, integer);

CREATE OR REPLACE FUNCTION public.claim_newsletter_deliveries(p_edition_id uuid, p_lease_token uuid, p_limit integer DEFAULT 10, p_lease_seconds integer DEFAULT 90)
RETURNS SETOF public.newsletter_deliveries
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
BEGIN
  PERFORM 1 FROM public.newsletter_editions
   WHERE id = p_edition_id AND lease_token = p_lease_token AND lease_expires_at > now() AND status = 'sending'
   FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;

  UPDATE public.newsletter_deliveries
     SET status = 'unknown', lease_expires_at = NULL,
         last_error = COALESCE(last_error, 'Execution lease expired; provider outcome requires reconciliation'), updated_at = now()
   WHERE edition_id = p_edition_id AND status = 'sending' AND lease_expires_at <= now();

  RETURN QUERY
  WITH picked AS (
    SELECT edition_id, recipient_email FROM public.newsletter_deliveries
     WHERE edition_id = p_edition_id AND status IN ('pending', 'failed') AND attempts < 3
     ORDER BY recipient_email FOR UPDATE SKIP LOCKED LIMIT GREATEST(1, LEAST(p_limit, 100))
  )
  UPDATE public.newsletter_deliveries AS d
     SET status = 'sending', attempts = d.attempts + 1,
         lease_expires_at = now() + make_interval(secs => GREATEST(30, LEAST(p_lease_seconds, 300))),
         last_error = NULL, updated_at = now()
    FROM picked
   WHERE d.edition_id = picked.edition_id AND d.recipient_email = picked.recipient_email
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
SET search_path = pg_catalog, public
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
     AND lease_token = p_lease_token
     AND lease_expires_at > now()
     AND status = 'sending';
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_newsletter_edition(date, text[], jsonb, uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_newsletter_deliveries(uuid, uuid, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.finish_newsletter_edition(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_newsletter_edition(date, text[], jsonb, uuid, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_newsletter_deliveries(uuid, uuid, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.finish_newsletter_edition(uuid, uuid, text) TO service_role;

COMMENT ON TABLE public.newsletter_editions IS
  'One immutable story selection per local newsletter date, with an atomic lease for overlapping cron protection.';
COMMENT ON TABLE public.newsletter_deliveries IS
  'Recipient-level newsletter provider state. Accepted is distinct from delivered; unknown outcomes are never blindly retried.';
COMMENT ON TABLE public.resend_webhook_events IS
  'Idempotency ledger for verified Resend webhook events.';

-- Keep the schema aligned with the sender's explicit unsubscribe outcome and metrics.
ALTER TABLE public.newsletter_deliveries
  DROP CONSTRAINT IF EXISTS newsletter_deliveries_status_check;
ALTER TABLE public.newsletter_deliveries
  ADD CONSTRAINT newsletter_deliveries_status_check
  CHECK (status IN ('pending', 'sending', 'accepted', 'delivered', 'delayed', 'bounced', 'complained', 'failed', 'unknown', 'skipped'));
ALTER TABLE public.newsletter_story_history
  ADD COLUMN IF NOT EXISTS accepted_count integer NOT NULL DEFAULT 0 CHECK (accepted_count >= 0);

ALTER TABLE public.resend_webhook_events
  ADD COLUMN IF NOT EXISTS delivery_token uuid;
ALTER TABLE public.resend_webhook_events
  ADD COLUMN IF NOT EXISTS processing_status text NOT NULL DEFAULT 'unmatched';
ALTER TABLE public.resend_webhook_events
  ADD COLUMN IF NOT EXISTS matched_at timestamptz;
ALTER TABLE public.resend_webhook_events DROP CONSTRAINT IF EXISTS resend_webhook_events_processing_status_check;
ALTER TABLE public.resend_webhook_events ADD CONSTRAINT resend_webhook_events_processing_status_check CHECK (processing_status IN ('unmatched', 'matched', 'ignored'));

DROP FUNCTION IF EXISTS public.apply_resend_webhook_event(text, text, text, text, timestamptz, uuid);
CREATE FUNCTION public.apply_resend_webhook_event(
 p_event_id text, p_event_type text, p_provider_message_id text, p_status text,
 p_event_at timestamptz DEFAULT now(), p_delivery_token uuid DEFAULT NULL
)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE inserted_rows integer; affected_edition uuid;
BEGIN
 INSERT INTO public.resend_webhook_events(event_id,event_type,provider_message_id,delivery_token,processing_status)
 VALUES(p_event_id,p_event_type,p_provider_message_id,p_delivery_token,CASE WHEN p_status IS NULL THEN 'ignored' ELSE 'unmatched' END)
 ON CONFLICT(event_id) DO NOTHING;
 GET DIAGNOSTICS inserted_rows = ROW_COUNT;
 IF inserted_rows = 0 THEN RETURN 'duplicate'; END IF;

 IF p_status IS NOT NULL AND (p_provider_message_id IS NOT NULL OR p_delivery_token IS NOT NULL) THEN
  UPDATE public.newsletter_deliveries SET
   status=CASE WHEN status='complained' THEN 'complained' WHEN status='bounced' THEN 'bounced'
    WHEN p_status='complained' THEN 'complained' WHEN p_status='bounced' THEN 'bounced'
    WHEN p_status='delivered' THEN 'delivered' WHEN status='delivered' THEN 'delivered'
    WHEN p_status='delayed' THEN 'delayed'
    WHEN p_status='accepted' AND status IN ('pending','sending','failed','unknown') THEN 'accepted'
    WHEN p_status='failed' AND status IN ('pending','sending','accepted','unknown') THEN 'failed' ELSE status END,
   provider_message_id=COALESCE(provider_message_id,p_provider_message_id),
   accepted_at=CASE WHEN p_status IN ('accepted','delivered','delayed','bounced','complained') THEN COALESCE(accepted_at,p_event_at) ELSE accepted_at END,
   delivered_at=CASE WHEN p_status='delivered' THEN COALESCE(delivered_at,p_event_at) ELSE delivered_at END,
   last_error=CASE WHEN p_status IN ('accepted','delivered','delayed','bounced','complained') THEN NULL ELSE last_error END,
   lease_expires_at=NULL,updated_at=now()
   WHERE (p_delivery_token IS NOT NULL AND delivery_token=p_delivery_token)
      OR (p_delivery_token IS NULL AND p_provider_message_id IS NOT NULL AND provider_message_id=p_provider_message_id)
   RETURNING edition_id INTO affected_edition;
  IF affected_edition IS NOT NULL THEN
   UPDATE public.resend_webhook_events SET processing_status='matched',matched_at=now() WHERE event_id=p_event_id;
   UPDATE public.newsletter_story_history h SET
    delivered_count=(SELECT count(*)::integer FROM public.newsletter_deliveries d WHERE d.edition_id=affected_edition AND d.delivered_at IS NOT NULL),
    accepted_count=(SELECT count(*)::integer FROM public.newsletter_deliveries d WHERE d.edition_id=affected_edition AND d.accepted_at IS NOT NULL)
    WHERE h.edition_id=affected_edition;
  END IF;
 END IF;
 IF p_status IS NULL THEN RETURN 'ignored'; END IF;
 IF affected_edition IS NOT NULL THEN RETURN 'matched'; END IF;
 RETURN 'unmatched';
END;
$$;

REVOKE ALL ON FUNCTION public.apply_resend_webhook_event(text, text, text, text, timestamptz, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_resend_webhook_event(text, text, text, text, timestamptz, uuid) TO service_role;

-- Reconcile the narrow race where a provider webhook arrives just before the
-- sender first creates its story-history rows.
CREATE OR REPLACE FUNCTION public.sync_newsletter_story_delivery_counts(p_edition_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  updated_rows integer;
BEGIN
  UPDATE public.newsletter_story_history h
     SET delivered_count = (
           SELECT count(*)::integer FROM public.newsletter_deliveries d
            WHERE d.edition_id = p_edition_id AND d.delivered_at IS NOT NULL
         ),
         accepted_count = (
           SELECT count(*)::integer FROM public.newsletter_deliveries d
            WHERE d.edition_id = p_edition_id AND d.accepted_at IS NOT NULL
         )
   WHERE h.edition_id = p_edition_id;
  GET DIAGNOSTICS updated_rows = ROW_COUNT;
  RETURN updated_rows;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_newsletter_story_delivery_counts(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_newsletter_story_delivery_counts(uuid) TO service_role;

DROP FUNCTION IF EXISTS public.finalize_newsletter_edition(uuid, uuid, text);
CREATE OR REPLACE FUNCTION public.finalize_newsletter_edition(p_edition_id uuid,p_lease_token uuid,p_status text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE
 v_edition public.newsletter_editions%ROWTYPE;
 v_accepted integer;
 v_delivered integer;
 v_pending integer;
 v_exhausted integer;
 v_final_status text;
BEGIN
 IF p_status NOT IN ('partial','completed','failed') THEN RAISE EXCEPTION 'Invalid newsletter edition status'; END IF;
 SELECT * INTO v_edition FROM public.newsletter_editions
  WHERE id=p_edition_id AND lease_token=p_lease_token AND lease_expires_at>now() AND status='sending' FOR UPDATE;
 IF NOT FOUND THEN RETURN NULL; END IF;

 -- Serialize against webhook updates and calculate the final state from locked rows.
 PERFORM 1 FROM public.newsletter_deliveries WHERE edition_id=p_edition_id FOR UPDATE;
 SELECT count(*) FILTER(WHERE accepted_at IS NOT NULL)::integer,
        count(*) FILTER(WHERE delivered_at IS NOT NULL)::integer,
        count(*) FILTER(WHERE status IN ('pending','sending','unknown') OR (status='failed' AND attempts<3))::integer,
        count(*) FILTER(WHERE status='failed' AND attempts>=3)::integer
   INTO v_accepted,v_delivered,v_pending,v_exhausted
   FROM public.newsletter_deliveries WHERE edition_id=p_edition_id;
 v_final_status:=CASE WHEN v_pending>0 THEN 'partial' WHEN v_exhausted>0 THEN 'failed' ELSE 'completed' END;

 IF v_accepted>0 THEN
  INSERT INTO public.newsletter_story_history(article_id,article_title,source,source_url,newsletter_date,sent_at,delivery_status,delivered_count,accepted_count,edition_id)
  SELECT s.article_id,s.article_title,s.source,s.source_url,v_edition.edition_date,now(),
         CASE WHEN v_final_status='completed' THEN 'sent' ELSE 'partial' END,v_delivered,v_accepted,p_edition_id
    FROM jsonb_to_recordset(v_edition.selected_stories) AS s(article_id text,article_title text,source text,source_url text)
   WHERE s.article_id IS NOT NULL AND s.article_title IS NOT NULL
  ON CONFLICT(article_id) DO NOTHING;
 END IF;

 UPDATE public.newsletter_story_history
    SET delivered_count=v_delivered,accepted_count=v_accepted,
        delivery_status=CASE WHEN v_final_status='completed' THEN 'sent' ELSE 'partial' END
  WHERE edition_id=p_edition_id;
 UPDATE public.newsletter_editions
    SET status=v_final_status,lease_token=NULL,lease_expires_at=NULL,updated_at=now(),
        completed_at=CASE WHEN v_final_status='completed' THEN now() ELSE completed_at END
  WHERE id=p_edition_id AND lease_token=p_lease_token;
 IF NOT FOUND THEN RAISE EXCEPTION 'Newsletter edition lease ownership changed during finalisation'; END IF;
 RETURN jsonb_build_object('status',v_final_status,'accepted_count',v_accepted,'delivered_count',v_delivered);
END;
$$;
REVOKE ALL ON FUNCTION public.finalize_newsletter_edition(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_newsletter_edition(uuid,uuid,text) TO service_role;

CREATE OR REPLACE FUNCTION public.reconcile_resend_webhook_events(p_edition_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE e public.resend_webhook_events%ROWTYPE; affected uuid; matched_count integer:=0; mapped_status text;
BEGIN
 FOR e IN SELECT * FROM public.resend_webhook_events
   WHERE processing_status='unmatched'
    AND event_type IN ('email.sent','email.delivered','email.delivery_delayed','email.bounced','email.complained','email.failed','email.suppressed')
   ORDER BY received_at FOR UPDATE SKIP LOCKED
 LOOP
  mapped_status:=CASE e.event_type WHEN 'email.sent' THEN 'accepted' WHEN 'email.delivered' THEN 'delivered'
   WHEN 'email.delivery_delayed' THEN 'delayed' WHEN 'email.bounced' THEN 'bounced' WHEN 'email.complained' THEN 'complained' ELSE 'failed' END;
  UPDATE public.newsletter_deliveries SET
   status=CASE WHEN status='complained' THEN 'complained' WHEN status='bounced' THEN 'bounced'
    WHEN mapped_status='complained' THEN 'complained' WHEN mapped_status='bounced' THEN 'bounced'
    WHEN mapped_status='delivered' THEN 'delivered' WHEN status='delivered' THEN 'delivered'
    WHEN mapped_status='delayed' THEN 'delayed'
    WHEN mapped_status='accepted' AND status IN ('pending','sending','failed','unknown') THEN 'accepted'
    WHEN mapped_status='failed' AND status IN ('pending','sending','accepted','unknown') THEN 'failed' ELSE status END,
   provider_message_id=COALESCE(provider_message_id,e.provider_message_id),
   accepted_at=CASE WHEN mapped_status IN ('accepted','delivered','delayed','bounced','complained') THEN COALESCE(accepted_at,e.received_at) ELSE accepted_at END,
   delivered_at=CASE WHEN mapped_status='delivered' THEN COALESCE(delivered_at,e.received_at) ELSE delivered_at END,
   lease_expires_at=NULL,updated_at=now()
   WHERE ((e.delivery_token IS NOT NULL AND delivery_token=e.delivery_token)
       OR (e.delivery_token IS NULL AND e.provider_message_id IS NOT NULL AND provider_message_id=e.provider_message_id))
    AND (p_edition_id IS NULL OR edition_id=p_edition_id)
   RETURNING edition_id INTO affected;
  IF affected IS NOT NULL THEN
   UPDATE public.resend_webhook_events SET processing_status='matched',matched_at=now() WHERE event_id=e.event_id;
   UPDATE public.newsletter_story_history h SET
    delivered_count=(SELECT count(*)::integer FROM public.newsletter_deliveries d WHERE d.edition_id=affected AND d.delivered_at IS NOT NULL),
    accepted_count=(SELECT count(*)::integer FROM public.newsletter_deliveries d WHERE d.edition_id=affected AND d.accepted_at IS NOT NULL)
    WHERE h.edition_id=affected;
   matched_count:=matched_count+1;
  END IF;
  affected:=NULL;
 END LOOP;
 RETURN matched_count;
END;
$$;
REVOKE ALL ON FUNCTION public.reconcile_resend_webhook_events(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_resend_webhook_events(uuid) TO service_role;

