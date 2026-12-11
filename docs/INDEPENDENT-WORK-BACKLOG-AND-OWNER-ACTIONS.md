# PulseAI — Independent Work Backlog and Owner Action Register

This is the working checklist for continuing PulseAI development without requiring owner input at every step. Items marked **Owner action** are deliberately parked for later. No item in this document authorises a production merge, deployment, live migration, or payment/email-provider change.

## A. Work I can continue independently

### A1. Repository and application audit

- [x] Identify the production default branch and candidate launch branch from GitHub.
- [x] Record the proposed website structure and current route inventory.
- [x] Review key authentication/session, newsletter, cron, webhook, and database-migration code.
- [x] Create the first security and site-foundation review.
- [ ] Complete a route-by-route audit of API methods, authentication, validation, rate limiting, error handling, and cache headers.
- [ ] Trace all database table reads/writes and identify which routes require service-role access.
- [ ] Review every page for canonical URL, title, description, Open Graph metadata, robots directives, and internal navigation.
- [ ] Review mobile navigation, keyboard access, semantic headings, focus states, contrast, and form error states.
- [ ] Review dependency versions, Node runtime, build/lint scripts, and CI configuration.
- [ ] Build a regression test matrix before changing security-sensitive code.
- [ ] Review the candidate branch's full PR diff and existing tests, not only the files touched in the first review.

### A2. Security fixes to prepare on a development branch

These should be implemented only with focused tests and reviewed diffs. Keep them separate from content/design work.

- [ ] Make cookie parsing resilient to malformed percent-encoding; malformed cookies must resolve to signed-out state, not crash the request.
- [ ] Add one-time magic-link consumption using a server-side nonce/token record with atomic consume semantics.
- [ ] Add durable Razorpay webhook event idempotency and safe event ordering/state reconciliation.
- [ ] Verify subscription ownership and identity mapping before applying premium changes; do not rely solely on an email in subscription notes.
- [ ] Bound webhook request-body size and handle stream errors.
- [ ] Check and handle every database write result in webhook and confirmation flows.
- [ ] Replace process-local rate limits on abuse-sensitive endpoints with a shared store or suitable platform-level controls. If no shared store is configured, fail safely or clearly document the reduced protection.
- [ ] Add request body/field length limits and method checks consistently.
- [ ] Add security tests for invalid signatures, replayed tokens, expired tokens, malformed cookies, duplicate webhooks, out-of-order webhooks, and rate-limit bypass scenarios.
- [ ] Review CSP reports and prepare a tested enforcement policy; do not blindly switch report-only to enforce.
- [ ] Reassess session secret fallback: use a dedicated strong SESSION_SECRET and avoid silently coupling session signing to CRON_SECRET.
- [ ] Ensure secrets remain server-only and are never exposed in public runtime config or logs.

### A3. Database and Daily Pulse design

**Current observed behaviour:** `generate-pulse` upserts `pulse_takes` on `category`. That stores the latest take per category and overwrites the previous one. This is not a historical archive.

Proposed future model (design only; no SQL executed):

**`pulse_editions`**
- `id` — stable primary key
- `edition_date` — publication date in the publication's chosen timezone
- `status` — draft, published, corrected, withdrawn
- `published_at`, `updated_at`
- `edition_title`, `intro`
- `source_run_id` or generation metadata for auditability

Unique key: one canonical edition per `edition_date` (unless the editorial policy explicitly supports multiple editions per day).

**`pulse_edition_items`**
- `id`
- `edition_id` — foreign key
- `category` — controlled category value
- `article_id`, `article_title`, `article_link`, `source`
- `source_published_at`
- `take_engineer`, `take_pm`, `take_founder`, `take_email`
- `position`
- `created_at`

Constraints and behaviour:
- Unique `(edition_id, category)` if each edition has at most one story per category.
- Keep article source URLs and publication dates for traceability.
- Store the generated text as a snapshot; do not depend on live RSS to reconstruct a past edition.
- A published edition should be immutable by default. Corrections should create a recorded revision/audit entry rather than silently replacing the original.
- Keep the existing `pulse_takes` as the current homepage compatibility view during transition, or populate it from the latest published edition until the frontend has been migrated.
- Build a staging migration and backfill plan. Existing `pulse_takes` records represent only the current latest state; do not invent missing historical editions.
- Add publication status and date-based pages only after durable records exist.

### A4. Editorial and content operations

Proposed editorial roles and workflows:

**Monthly Editorial (Editor-in-Chief)**
1. Select one significant theme and define the central argument.
2. Create a short editorial brief: audience, thesis, evidence needed, counterargument, implications, and desired reader takeaway.
3. Research primary sources and record source links and dates.
4. Draft the article with clear distinction between verified fact, interpretation, and forecast.
5. Fact-check names, dates, figures, quotes, and claims.
6. Add author bio/role only from owner-approved factual information.
7. Run editorial/legal review for sensitive claims, attribution, privacy, defamation, and conflicts.
8. Publish with a permanent URL, date, author, summary, sources, and correction contact.
9. Add links from relevant Daily Pulse editions and topic pages.
10. Review/update only when materially necessary; preserve correction history.

**Guest Blog**
1. Receive a proposal or complete draft.
2. Confirm the contributor's identity, ownership, originality, and right to submit images.
3. Check relevance, factual support, conflicts, commercial links, and AI-generated content disclosure where relevant.
4. Edit for clarity without changing the author's meaning.
5. Obtain contributor approval of material edits and final copy.
6. Publish with a contributor byline, bio supplied/approved by the contributor, disclosures, and permanent URL.
7. Maintain a correction/takedown contact process.

**Daily Pulse**
1. Ingest feed items.
2. Deduplicate and score relevance.
3. Verify the original source and publication date.
4. Select stories under a transparent category mix.
5. Generate a draft explanation.
6. Human-review accuracy, context, and usefulness before publication.
7. Store a dated immutable edition snapshot.
8. Publish and link to source articles.
9. Monitor corrections and source removals.

AI-generated summaries must not be presented as original reporting or as direct quotations. A source link should be visible near the summary. Keep a correction channel and a transparent AI-use statement in the editorial policy.

### A5. SEO and publication quality

- [ ] Keep only indexable, useful pages in the sitemap.
- [ ] Ensure utility/authentication/confirmation/unsubscribe pages are noindex.
- [ ] Do not list rolling RSS items as permanent archive entries unless PulseAI retains a stable copy and route.
- [ ] Give authored content a canonical URL, unique title, description, author, published/modified dates, and social metadata.
- [ ] Add structured data only when page content supports it; do not claim publisher credentials or organization details that have not been verified.
- [ ] Add visible breadcrumbs where appropriate and matching BreadcrumbList data.
- [ ] Ensure each topic hub has a unique editorial introduction and useful curated links before indexing.
- [ ] Add an XML sitemap index only if multiple sitemaps become necessary.
- [ ] Check robots.txt and canonical host consistency.
- [ ] Check broken links, redirect chains, duplicate titles, missing alt text, and orphaned authored articles.
- [ ] Avoid keyword stuffing, mass-generated thin pages, and artificial publication dates.

## B. Owner actions — parked for later

These require access, factual decisions, credentials, or explicit approval from the owner.

### Deployment and provider configuration
- [ ] Confirm Vercel Project Settings → Git → Production Branch.
- [ ] Confirm the intended production domain and `NEXT_PUBLIC_SITE_URL`.
- [ ] Check required environment-variable names are present in Vercel (never share values in chat).
- [ ] Confirm Resend sender domain is verified and the intended `NEWSLETTER_FROM` address.
- [ ] Confirm Razorpay test/live mode, plan IDs, webhook URL, selected events, and webhook secret.
- [ ] Confirm Supabase project, backup/restore availability, schema and current RLS policies.
- [ ] Run any approved production migration only after staging verification and a restorable backup.
- [ ] Approve any merge to `main` and any production deployment explicitly.

### Editorial and brand facts
- [ ] Confirm the public About-page facts: what PulseAI is, who operates it, location if it should be public, and contact details.
- [ ] Confirm Editor-in-Chief's public name, approved bio, and byline.
- [ ] Approve editorial standards: sourcing, corrections, AI assistance disclosure, conflicts, sponsored content, guest submissions, and takedown process.
- [ ] Approve the monthly editorial's subject and editorial position.
- [ ] Confirm guest-contributor submission policy and whether submissions are open.
- [ ] Approve public contact email and response expectations.
- [ ] Approve topic taxonomy and which topics PulseAI can maintain consistently.
- [ ] Approve final pricing/trial language against the actual Razorpay configuration and terms.

### Live validation
- [ ] Test real newsletter confirmation and unsubscribe using controlled test addresses.
- [ ] Test Razorpay checkout and webhook in test mode before live transactions.
- [ ] Test scheduled cron execution with the real configured secret.
- [ ] Test Gemini generation with the configured provider.
- [ ] Verify member sign-in and Deep Dive access end-to-end.
- [ ] Check production logs and alerts after a controlled release.

## C. Launch acceptance gates

Do not call the site launch-ready until all applicable gates pass:

1. **Security:** no known critical/high issue remains; secrets are server-only; auth and admin/publishing boundaries are tested.
2. **Data:** backups/restores are understood; migrations are tested; archive retention and correction behaviour are defined.
3. **Payments:** webhook authenticity, idempotency, event ordering, subscription lifecycle, and entitlement checks pass.
4. **Email:** double opt-in, unsubscribe, sender identity, bounce/failure handling, and abuse protection pass.
5. **Content:** editorial roles, sourcing, correction policy, contributor rights, and bylines are real and approved.
6. **SEO:** canonical URLs, sitemap, robots, metadata, structured data, and permanent authored URLs are verified.
7. **UX/accessibility:** mobile, keyboard, screen-reader semantics, contrast, and form states are checked.
8. **Operations:** cron, alerts, provider outages, rollback, and owner access are documented.
9. **Release:** explicit owner approval for merge, migration, and deployment.

## D. Current branch and change boundary

- Working candidate branch: `site-foundation-review`
- Base: `launch-fixes`
- Review document: `docs/SITE-FOUNDATION-AND-SECURITY-REVIEW.md`
- This backlog is planning and implementation guidance. It does not authorise production changes.
