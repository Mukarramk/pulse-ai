# PulseAI — Site Foundation and Security Review

**Review basis:** repository branch `launch-fixes` at commit `805b7a5df6b30a0c6b08df350f0db61edfe3396c`, compared with the existing `main` production baseline. This document records code-level observations only. It does not certify the live deployment, database, payment account, email provider, or Vercel configuration.

## 1. Current site structure observed

Existing public routes include:

- `/` — homepage with live RSS aggregation, the latest four-category Pulse, newsletter signup, and Pro pricing.
- `/blog` and `/blog/[slug]` — Markdown-backed original blog posts.
- `/deep-dives` and `/deep-dives/[slug]` — Markdown-backed premium analysis.
- `/article/[id]` — RSS article route.
- `/privacy`, `/terms`, `/refund` — legal pages.
- `/signin`, `/confirm`, `/unsubscribe`, `/unsubscribed` — member and subscriber flows.

There are no `/about`, `/contact`, `/editorial`, `/editorial-policy`, `/daily`, or topic-hub pages in the inspected branch.

## 2. Recommended information architecture

Do not add pages merely to increase the URL count. Each indexable route should have a distinct purpose and useful original content.

| Priority | Route | Purpose | Recommendation |
|---|---|---|---|
| P0 | `/` | Permanent publication home | Keep the homepage as the stable brand and discovery page; strengthen its explanation of the publication, coverage, and editorial value. |
| P1 | `/about` | Who PulseAI is and what readers can expect | Add a concise, factual About page. Do not invent staff biographies, credentials, or company claims. |
| P1 | `/editorial-policy` | Trust, sourcing, AI use, corrections, conflicts | Publish only after the actual operating standards are agreed and can be followed. |
| P1 | `/contact` | Corrections, tips, partnerships, general contact | Add a clear contact route. Avoid exposing private addresses or adding an unprotected public email-sending endpoint. |
| P1 | `/editorial` | Monthly Editor-in-Chief perspective | Keep separate from the guest Blog. Each monthly piece should have its own permanent URL and archive. |
| P1 | `/blog` | Guest contributions | Preserve the existing URL and purpose; identify contributor and disclosure details on each post. |
| P1* | `/daily` | Daily edition archive | Build only after the data model stores immutable dated editions. The current generator upserts one row per category, replacing the prior take. |
| P2 | `/topics/[topic]` | Useful topical landing pages | Start with a small number of topics only when each can contain a meaningful introduction, curated links, and a maintained body of relevant articles. Avoid thin tag pages. |
| P2 | `/library` | Searchable evergreen resource collection | Consider later, once there is enough original material to justify it. |

`* /daily` is strategically valuable but depends on a database change and a safe backfill/retention plan. It should not be faked by presenting the current RSS feed as a historical archive.

### Editorial separation

- **Editorial:** one original monthly article from the permanent Editor-in-Chief, expressing PulseAI's considered perspective.
- **Guest Blog:** separately labelled outside contributions, with author identity and relevant disclosures.
- **Deep Dives:** premium long-form analysis.
- **Daily Pulse:** short daily curation and explanation, with permanent dated edition URLs only after historical storage exists.

These are distinct products, not interchangeable content categories.

## 3. SEO and crawlability observations

### What exists

- The application emits canonical URLs through `pages/_app.js`.
- A generated XML sitemap exists at `pages/sitemap.xml.js`.
- The sitemap includes the homepage, Blog and Deep Dives indexes, Markdown posts, and up to 100 currently fetched RSS articles.
- Blog and Deep Dive articles are Markdown-backed and have individual routes.

### Limitations to address

1. The sitemap's RSS article entries are based on the current feed fetch. RSS feeds are rolling windows, so older article URLs may disappear from the sitemap and may no longer be resolvable. They should not be represented as a durable PulseAI archive unless PulseAI stores them.
2. The Daily Pulse generator upserts by category. It overwrites the latest category record rather than preserving a dated edition.
3. The sitemap does not currently list the proposed About, Contact, Editorial, Editorial Policy, or topic pages because those routes do not exist.
4. Do not index login, confirmation, unsubscribe, or other utility pages. The sign-in and unsubscribe pages already set noindex; verify all utility routes consistently.
5. Add structured data only where it accurately describes the page (for example, Organization/NewsMediaOrganization only if the entity details are true, Article for real authored articles, and BreadcrumbList where visible breadcrumbs exist).
6. Each authored page needs a unique title, useful meta description, canonical URL, descriptive headings, and meaningful internal links.
7. A sitemap helps discovery; it does not make thin or duplicated pages rank. Prioritise useful original reporting and analysis.

## 4. Security review — launch-fixes code

### Positive changes observed

- Cron and internal newsletter routes call `requireCron`, which fails closed if `CRON_SECRET` is absent and uses timing-safe comparison.
- The Supabase client used by application code is server-side and requires `SUPABASE_SERVICE_ROLE_KEY`.
- The Deep Dive detail route checks membership server-side and sets private/no-store caching; non-members receive `content: null`.
- Unsubscribe and confirmation GET requests do not mutate subscription state; POST is required.
- Razorpay webhook signature verification is performed against the raw request body.
- Several public endpoints validate email and apply basic rate limits.
- HTML values inserted into email templates are escaped, and external URLs are restricted to HTTP(S).

### Findings requiring remediation or verification

**S1 — Database migration conflict risk**

`supabase/launch-migration.sql` creates a unique index on `lower(email)`, while the Razorpay webhook upserts with `onConflict: 'email'`. A unique expression index on `lower(email)` is not the same as a plain unique constraint on `email` for PostgREST conflict inference. The migration comment itself notes that a plain unique constraint may be required. Verify actual existing constraints and duplicates before any migration. Do not run the migration until the application/database compatibility is established.

**S1 — Webhook event ordering and idempotency**

The Razorpay webhook does not persist processed event IDs or compare event timestamps/state transitions. Retries and out-of-order events can repeat side effects or allow an older revoke/grant event to overwrite a newer membership state. Introduce a durable webhook event ledger and deterministic subscription-state reconciliation before treating this flow as payment-safe.

**S1 — Webhook subscription identity**

The webhook trusts `subscription.notes.email` after signature verification and upserts by email. Confirm that every accepted event is associated with the expected subscription/customer and that the subscription ID cannot silently replace a different active subscription for the same email. Verify the actual Razorpay event payloads and business rules.

**S2 — Magic links are not single-use**

`lib/session.js` signs a 15-minute login token, but the token is stateless and is not consumed after use. A copied link can be replayed until expiry. Consider a random one-time nonce stored server-side and consumed atomically, or another replay-resistant design.

**S2 — Cookie parsing can throw**

`parseCookies` calls `decodeURIComponent` on cookie values without handling malformed percent-encoding. A malformed cookie can throw before session resolution. Make parsing defensive and ensure malformed cookies resolve to signed-out state.

**S2 — In-memory rate limits are not enforceable global limits**

`lib/auth.js` explicitly stores counters in a process-local Map. Serverless instances do not share that state, so attackers can bypass limits by reaching different instances or after cold starts. Use a shared rate-limit store or edge/WAF controls for endpoints that can send email or create paid subscriptions. Keep per-email and per-IP controls.

**S2 — Content Security Policy is report-only**

The current CSP header is `Content-Security-Policy-Report-Only`. It reports but does not block violations. Keep it report-only while collecting legitimate reports, then test and enforce a restrictive policy. Do not switch to enforcement without testing analytics, fonts, images, and Razorpay checkout.

**S2 — Body size and input bounds**

The webhook reads the raw request body into memory without an explicit application-level size limit. Confirm platform limits and add a bounded stream/parser guard. Review all public API routes for request-size and field-length limits.

**S2 — Confirmation and webhook database writes**

The confirmation route checks the update error, but the webhook's follow-up `confirmed_at` update does not inspect its returned error. Handle and log that failure explicitly so the system does not silently report a fully successful event when the secondary write failed.

**S3 — Secrets/configuration and production readiness**

The code expects server-only secrets including `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `SESSION_SECRET`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `RESEND_API_KEY`. Verify presence by variable name only in deployment settings; never share values in chat or commit them. Confirm that no secret is exposed through a `NEXT_PUBLIC_` variable. A public Razorpay key ID is expected to be client-visible.

**S3 — CSP and third-party script surface**

The current policy allows inline scripts. Evaluate nonce/hash-based script policy and minimise third-party script permissions when practical. Avoid weakening the policy merely to make a build pass.

### Migration safety gate

Before a database migration is approved:

1. Inspect the live schema, unique constraints, duplicate/case-variant emails, RLS status, and current policies.
2. Confirm every route and page that accesses `subscribers` and `pulse_takes` uses the server-only service-role client.
3. Confirm no client-side bundle imports the server Supabase helper.
4. Test the migration on a copy/staging database.
5. Verify public anon access is denied and application server operations still work.
6. Take/verify a restorable backup and obtain explicit approval before production execution.

## 5. Work sequencing

1. Finish the code/security review of `launch-fixes`; do not merge it into `main` yet.
2. Resolve migration, webhook idempotency/state ordering, magic-link replay, cookie parsing, and shared rate-limiting design.
3. Confirm build and automated tests on the candidate branch; run real provider tests only in controlled test environments.
4. Build the permanent About, Contact, Editorial, and Editorial Policy pages using verified facts and approved copy.
5. Design the dated Daily Pulse archive data model and migration separately; preserve current content before changing write behavior.
6. Add topic hubs only when there is sufficient unique material.
7. Complete SEO metadata, sitemap, robots directives, structured data, and internal linking.
8. Run accessibility, mobile, route, security, and production-readiness checks.
9. Keep production branch selection, environment variables, live migrations, and production deployment as owner-controlled tasks requiring explicit approval.

## 6. Scope and safety boundary

This review did not change production code, database records, environment variables, Vercel settings, payment configuration, or live subscriber data. No merge or production deployment is authorised by this document.
