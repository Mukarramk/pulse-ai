# PulseAI Trackers and Automation

## Purpose

Add two durable editorial products without changing the site's framework or existing publishing flows:

- AI Accountability Tracker: source-led records of material AI incidents, investigations, enforcement actions, settlements and corrections.
- India AI Policy Tracker: a status-aware record of Indian AI consultations, proposals, guidelines, rules and decisions.

The pages use the existing Next.js Pages Router, shared SiteChrome, and the current PulseAI design tokens. They do not introduce an App Router migration, a new CMS, a new subscription endpoint, or a database migration.

## Public data rules

- Only entries in the two reviewed JSON datasets are rendered publicly.
- Every public record must have a stable ID, an HTTPS primary source, a clear authority, a last-verified date and a precise legal or procedural status.
- A consultation or proposal must never be described as enacted law.
- An allegation, complaint or investigation must never be described as a finding of liability.
- Corrections and material status changes must be recorded in the entry's update history.
- No placeholder source URLs or unverified sample cases may be published.

## Automation

The GitHub Actions workflow runs daily and on manual dispatch. It checks the public RSS feeds in data/tracker-sources.json, filters relevant AI policy/accountability items, validates that each URL belongs to the approved source host, deduplicates by a stable hash of the normalized source URL, and stores candidates in data/trackers/inbox/.

The workflow opens or updates a pull request. It does not write to the public tracker datasets, merge its own pull request, deploy, or publish a record. Editorial review is required before a candidate can be promoted to a public dataset.

## Security and operating boundaries

- Workflow permissions are limited to repository contents and pull requests.
- The workflow uses the repository-scoped GitHub Actions token; no new external API key is required.
- No production secrets, Supabase credentials, subscriber data, payment data or member data are accessed.
- No database schema changes are included.
- Existing Vercel cron jobs, newsletter delivery, /api/subscribe, sitemap generation and feed routes remain otherwise unchanged.
- The tracker intake workflow is a candidate-discovery assistant, not a legal decision engine.

## Initial India policy record

The initial public record is MeitY's 24 December 2026 consultation paper, “Regulatory Framework for Artificial Intelligence in India”. It is explicitly classified as a stakeholder consultation draft, not a final Government of India decision. The paper invites comments by 15 January 2027. The official MeitY PDF is the primary source.

## Validation

Run node scripts/validate-trackers.js before merging. Run node scripts/tracker-intake.js to collect candidate items. The intake script may create unreviewed candidates only; it must never publish them.


## Subscription experience

The tracker hub and both tracker detail pages reuse the existing SignupBox component and /api/subscribe endpoint. This preserves the current confirmation, validation, rate limiting, Supabase subscriber records and attribution behavior. These forms subscribe readers to the existing PulseAI daily newsletter; they do not yet create a separate instant tracker-alert preference or promise immediate alert emails.

## Automation maturity and editorial ownership

The current scheduled intake is automated source discovery, not autonomous AI fact-checking. It polls the approved RSS feeds, applies keyword filters, normalizes source URLs, deduplicates candidates and creates an editorial-review PR. It does not yet call a language model, establish legal status, assess liability or generate publication-ready factual conclusions.

The accountable reviewer is the PulseAI editorial desk. A named editor must be assigned to inspect the original primary document, compare material claims and dates, verify the procedural status, review wording for fairness and approve any promotion into public data. The public tracker remains unchanged until that review is complete.

A later AI-assisted triage stage may extract candidate entities, dates, document types, relevant passages and suggested status labels, each linked to source evidence. It must label uncertainty and abstain when evidence is insufficient. AI output remains a draft recommendation; it cannot approve, merge or publish. Any hosted model/API integration requires an explicit cost, privacy and provider review before activation.

The workflow currently monitors the approved PIB and FTC RSS feeds only. It is not yet comprehensive coverage of every regulator, court, company notice or jurisdiction. Additional official feeds should be added in reviewed batches, with feed reliability and host allow-lists tested.


## Tracker page discoverability and editorial depth

The three tracker routes remain Next.js Pages Router pages using local JSON imports and no `getServerSideProps` or request-time data dependency. They therefore qualify for automatic static HTML generation during the site build. Do not add request-time rendering solely to make these pages indexable.

The global application shell emits a canonical URL based on the production site URL, and the sitemap explicitly includes the tracker hub and both detail routes. The robots route permits crawling and references the sitemap. Page-level title and description metadata are authored in each route; tracker pages also provide Open Graph and Twitter title/description values. Keep preview deployment URLs out of canonical metadata and sitemap output.

The tracker pages now explain scope, inclusion criteria, status distinctions, source verification, correction handling and coverage limitations. These sections are editorial methodology, not fabricated tracker entries. The accountability dataset may legitimately remain empty until a qualifying primary-source record has passed review.

SEO acceptance checks before release:
- Inspect built HTML for each route and confirm the main heading, explanatory copy, record state, canonical URL, title and description are present without client-side interaction.
- Confirm all three routes appear in the production sitemap and are crawlable under robots.txt.
- Check internal navigation, mobile layout, accessibility landmarks and all primary-source links.
- Validate page titles/descriptions and social metadata in rendered output; do not add keyword stuffing or unsupported structured data.
- Submit the production URLs in Search Console only after the separately approved production release. Indexing and ranking remain search-engine decisions, not guarantees.

The existing signup forms still subscribe to the daily PulseAI newsletter. They do not imply a separate tracker-alert product or instant notifications.
