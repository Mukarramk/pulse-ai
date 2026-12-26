# PulseAI automated publishing quality standards

This document describes the quality gates used by the automated daily publishing pipeline. Automation is intentional; the system must publish only when its source and verification requirements are met.

## Source network

Sources are grouped by role:

- **Independent reporting:** The Verge AI, TechCrunch AI, MIT Technology Review AI, Ars Technica AI, WIRED AI, IEEE Spectrum AI, The Decoder and ZDNET AI.
- **Primary sources:** OpenAI, Anthropic, Hugging Face, Google DeepMind, Google AI, AWS Machine Learning, Mistral AI, MIT News AI and NVIDIA.
- **Research discovery:** arXiv cs.AI, Google Research and Microsoft Research.

Primary-source announcements must be attributed as company or research-team statements. Research papers must not be described as peer-reviewed unless the source establishes that status. A source list is a candidate network, not an endorsement of every item it publishes.

## Candidate eligibility

A candidate must:

1. Have a valid publisher URL and a real publication date.
2. Be no more than 48 hours old at selection time; dates more than five minutes in the future are rejected.
3. Pass the AI/technology relevance filter.
4. Contain at least 180 usable source words after cleanup. If the RSS excerpt is thinner, fetch and extract the original publisher article page; skip the candidate if that still does not provide enough substantive text.
5. Not match an archived story ID or a near-duplicate headline from the preceding 30 days.
6. Respect the rolling publisher-diversity limit of two stories per publisher in 24 hours.

Missing dates remain unknown. They are never replaced with the time of ingestion. If no candidate passes, the category is left unchanged and no stale substitute is published.

## Generation and verification

Generated stories must be original, exactly two paragraphs and 120–180 words. The story and audience-specific takeaways must stay within the supplied source material.

A separate verification pass checks factual claims, names, dates, numbers, attribution, unsupported causation and material omissions. Supported and attributed claims must include exact source excerpts; the application checks that excerpts occur in the source text. At least two factual claims must pass this evidence check.

If verification fails or the verifier is unavailable, the candidate is skipped or publishing stops. This is an automated source-consistency control, not a guarantee of truth or a substitute for primary-source review on high-impact matters.

The archive retains the source excerpt, SHA-256 content hash, source fetch timestamp and method, usable word count, verification result and generation model to support later audits.

## Images

The system may use only image URLs declared by the publisher in RSS media metadata/enclosures or embedded in the original article body. It extracts up to three distinct images, rejects obvious tracking/decorative assets and tiny images, and keeps the publisher link and source attribution visible.

Do not use unrelated stock imagery, hotlink arbitrary search results or invent an image credit. If a source provides no suitable image, the story may publish without one rather than displaying a misleading visual. Image extraction is disabled by default for every feed; set imageReuseAllowed only after that publisher's terms or an explicit licence confirms republication/display rights. RSS inclusion alone does not grant republication rights: confirm each publisher's feed/image reuse terms before enabling its images in production, and disable image display for sources whose terms do not permit reuse.

Image alt text should describe the story context; captions identify the publisher supplying the image when that information is available.

## Newsletter deduplication

The newsletter selects only recent, eligible archive stories that have not previously been recorded in the newsletter story history table. The table uses article_id as a permanent unique key, so a story already included in a successfully sent edition is not selected again. Because the previous system did not retain a send ledger, the migration conservatively marks every archive story generated in the preceding 30 days as legacy-suppressed; this avoids accidental repeats at rollout, even if some of those stories were never actually emailed.

Within an edition, only one story per category is selected, near-duplicate headlines are filtered, and no publisher may contribute more than two stories. If no new eligible stories exist, the newsletter is skipped rather than repeating yesterday's content.

The story-history ledger is written only after Resend confirms at least one recipient was accepted. A ledger-write failure is reported as a partial result and must be investigated before the next send.

## Operational checks

- Review feed health counts and per-source errors from each generation run.
- Monitor the number of candidates rejected for age, duplicate status, weak source material, relevance and failed verification.
- Confirm that the image URLs render on desktop, mobile and common email clients.
- Keep the database migration and application release coordinated. Do not deploy the code before the image_urls, verification-audit and newsletter-history schema is present.


## Newsletter delivery reliability

The sender treats a newsletter as an immutable edition keyed to the India calendar date. An atomic database lease prevents overlapping cron executions from sending the same edition concurrently. The selected story snapshot and confirmed recipient snapshot are persisted before sending.

Recipients are tracked independently. The sender rechecks confirmation immediately before sending, records Resend acceptance separately from delivery, and uses stable idempotency keys. Batches are strict/atomic and capped at 100 messages; if a validation error rejects a batch, the sender falls back to individually idempotent sends. Explicit provider rejections can be retried up to three attempts. An ambiguous network or database outcome is marked `unknown` and is not automatically resent, because doing so after the provider's 24-hour idempotency window could duplicate an email.

The sender resumes the oldest unfinished edition before creating a new one.
Delivery milestones are stored independently of the current suppression state: accepted and delivered totals are derived from `accepted_at` and `delivered_at`, so a later bounce or complaint does not erase an earlier acceptance or delivery event.
 Unattempted recipients remain pending when the execution budget is reached. Unconfirmed or unsubscribed recipients are marked skipped. A permanently failed edition is surfaced to the owner instead of being silently retried forever.

### Resend delivery webhook

The signed webhook endpoint is `/api/webhooks/resend`. Configure a Resend webhook for the production URL and subscribe to:

- `email.sent`
- `email.delivered`
- `email.delivery_delayed`
- `email.bounced`
- `email.complained`
- `email.failed`
- `email.suppressed`

Store the webhook signing secret in the deployment environment as `RESEND_WEBHOOK_SECRET`; never commit or log it. The endpoint verifies the Svix signature and timestamp against the raw request body, records the event ID for idempotency, and reconciles the recipient using the immutable delivery tag and provider message ID. Provider acceptance is not described as inbox delivery. Bounces and complaints remain distinct terminal outcomes.

### Release prerequisites

- Apply `supabase/20261226_newsletter_delivery_reliability.sql` only after reviewing its schema, grants, constraints and functions; the application sender depends on these tables and RPCs.
- Configure `RESEND_WEBHOOK_SECRET` and the Resend webhook endpoint before enabling the new sender.
- Verify a test edition with a small controlled recipient set, including one unsubscribe, one provider rejection, one delivery webhook, a duplicate webhook, and a simulated timeout/unknown outcome.
- Confirm a second cron invocation resumes only unresolved recipients and does not resend accepted or delivered recipients.
- Do not enable production sending until migration, webhook configuration and these recovery tests are complete.


### Dependency audit note

The Resend Node SDK is pinned to `6.51.2`. The full lockfile audit still reports four high-severity advisories through Resend's optional `@react-email/render` peer chain (`html-to-text`, `htmlparser2` and `domutils`). On Node 24, `npm ci` reported zero vulnerabilities in the installed dependency tree; the full audit continues to report the optional peer packages recorded in the lockfile. PulseAI sends prebuilt HTML strings and does not import or invoke React Email rendering. The audit's forced remediation proposes downgrading the optional peer to `0.0.3`; that forced graph change is not accepted without compatibility evidence. Keep this residual finding visible, monitor upstream fixes, and rerun the full audit before release. Do not describe the dependency tree as vulnerability-free.


## Newsletter delivery recovery controls

Recipient claims require the active edition lease token. The database finalisation RPC locks the edition and its recipient rows, derives the final state from those rows, writes the story-history ledger and releases the lease in one transaction. The application treats a missing/false finalisation result as lost ownership and stops.

Verified Resend events are recorded in `resend_webhook_events`. The `processing_status` field distinguishes `matched`, `unmatched` and `ignored` events. Unmatched events are retained rather than silently treated as processed; the sender attempts reconciliation after provider message IDs have been persisted. An unmatched event or a recipient with status `unknown` must be reviewed against the Resend event log before any manual state change. Never automatically resend an ambiguous `unknown` delivery.

The two database migrations must be applied in timestamp order on an isolated staging database first:
1. `20261226_fresh_content_visuals_newsletter_dedupe.sql`
2. `20261226_newsletter_delivery_reliability.sql`

Apply each migration twice in staging to verify idempotency. Validate RLS, grants, function ownership/search paths, event ordering, lease expiry and recovery before requesting production approval. These migrations are not applied by the application and must not be run against production without separate explicit approval.
