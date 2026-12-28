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

## Automation status

Automated tracker intake is currently **disabled**. The scheduled source-intake workflow was removed before the static tracker release and must not be described as running on a schedule or monitoring feeds. No unattended polling, candidate PR creation, or automated publication is active.

The repository retains a local intake script and source configuration as implementation material for a future, separately reviewed workflow. Do not run or re-enable intake as part of routine publishing until the security review, permissions, failure handling, source coverage and editorial approval path have been tested and explicitly approved. Public tracker datasets remain manually maintained and editorially reviewed.

## Security and operating boundaries

- No tracker source-intake workflow is currently enabled, and no scheduled GitHub Actions intake job should be present on the production branch.
- Any future workflow requires a fresh permissions and token-scope review before activation.
- No production secrets, Supabase credentials, subscriber data, payment data or member data are accessed.
- No database schema changes are included.
- Existing Vercel cron jobs, newsletter delivery, /api/subscribe, sitemap generation and feed routes remain otherwise unchanged.
- Any future intake automation may assist with candidate discovery only; it must never make legal determinations or publish records.

## Reviewed public records

### India AI Policy Tracker

- MeitY's 24 December 2026 consultation paper, “Regulatory Framework for Artificial Intelligence in India”, is classified as a stakeholder consultation draft, not a final Government of India decision. The paper invites comments by 15 January 2027. The official MeitY PDF is the primary source.
- TRAI's draft guidelines on responsible AI use in telecommunication networks and services were released on 30 October 2026. The consultation closed on 4 December 2026 and TRAI's official page lists stakeholder submissions. The entry remains classified as a proposal; closure of consultation does not make the draft binding or final. The official TRAI consultation page and draft PDF are the primary sources.

### AI Accountability Tracker

- The FTC filed a complaint against Google LLC on 16 December 2026 concerning alleged default availability of Gemini and Gemini-powered Search features to children under 13 without adequate parental notice and verifiable parental consent. The FTC case page lists the matter as pending and links the complaint and proposed stipulated order.
- The entry distinguishes FTC allegations from judicial findings. The proposed order provides for a $1 billion civil penalty and safeguards, but is not represented as a final court judgment. The proposed order states that Google neither admits nor denies the complaint allegations. The FTC case page, complaint and proposed order are primary sources.

All three entries have explicit source links, procedural-status caveats, verification dates and update histories. The datasets are manually maintained; no source-intake automation is active.

## Validation

Run `node scripts/validate-trackers.js` before merging tracker data or code changes. Run `npm test` to exercise the tracker filter classification tests along with the existing unit tests, and `npm run build` for a production build. The intake script is not part of the active publishing process and must remain unused until its security review is complete. Validation does not itself approve a record for publication.


## Subscription experience

The tracker hub and both tracker detail pages reuse the existing SignupBox component and /api/subscribe endpoint. This preserves the current confirmation, validation, rate limiting, Supabase subscriber records and attribution behavior. These forms subscribe readers to the existing PulseAI daily newsletter; they do not yet create a separate instant tracker-alert preference or promise immediate alert emails.

## Automation maturity and editorial ownership

There is no active scheduled intake at present. The retained script is not an active service and must not be represented as polling feeds, creating editorial PRs or operating unattended. If reintroduced later, it may identify candidates only; it must not establish legal status, assess liability or generate publication-ready factual conclusions.

The accountable reviewer is the PulseAI editorial desk. A named editor must be assigned to inspect the original primary document, compare material claims and dates, verify the procedural status, review wording for fairness and approve any promotion into public data. The public tracker remains unchanged until that review is complete.

A later AI-assisted triage stage may extract candidate entities, dates, document types, relevant passages and suggested status labels, each linked to source evidence. It must label uncertainty and abstain when evidence is insufficient. AI output remains a draft recommendation; it cannot approve, merge or publish. Any hosted model/API integration requires an explicit cost, privacy and provider review before activation.

The source configuration contains a limited set of candidate feeds and does not constitute active monitoring or comprehensive coverage of regulators, courts, company notices or jurisdictions. Any future feed expansion must be reviewed in batches, with feed reliability and host allow-lists tested before activation.


## Static rendering, discoverability and SEO baseline

The tracker hub and detail pages are Next.js Pages Router pages with no `getServerSideProps`, `getInitialProps` or runtime data fetch. They import reviewed JSON at build time and are eligible for automatic static optimization / build-time prerendering. Client-side filtering in the explorer does not replace the server-rendered record content. Do not add request-time data fetching to these pages unless the rendering strategy is deliberately reviewed.

The three public tracker URLs are listed in `pages/sitemap.xml.js`, and `pages/robots.txt.js` allows public crawling while disallowing API routes. The shared `pages/_app.js` head emits one route-specific production canonical URL for each page. Each tracker page adds its own title, description, Open Graph and Twitter summary metadata. Internal links connect the hub and detail pages. The sitemap and robots endpoints remain server-generated; this does not make the tracker content pages dynamic.

The accountability page currently contains one published enforcement record; its methodology explains scope, evidence standards, procedural status distinctions, corrections and coverage limitations. The India policy page currently contains two published records: one open MeitY consultation and one TRAI proposal whose consultation has closed. Its methodology clarifies how consultation, draft, guidance, notified/enacted and in-force stages differ. A consultation or proposal must not be described as binding law.

SEO validation still required before release: inspect the actual preview's rendered HTML and response headers; confirm the three pages are prerendered in the Next.js build output; check canonical, title, description, robots directives, internal links, mobile layout, accessibility and source-link behaviour; fetch sitemap.xml and robots.txt from the preview; and confirm the production domain is used in canonical URLs. A successful build or sitemap entry does not guarantee Google indexing. After a separately approved production release, inspect the URLs in Google Search Console and monitor indexing and enhancement reports.

## Scope of this SEO and tracker-quality change

This branch changes the three tracker page templates, tracker stylesheet, preview-only robots response header, reviewed tracker datasets, tracker explorer filtering and this documentation. It does not change the source-intake workflow, subscription endpoint, site navigation, global metadata defaults, database, production settings or published articles. These changes remain confined to this pull request until all checks are complete and a separate release approval is given.

The explorer classifies completed records only when their status is explicitly `settlement` or `resolved`. Disputed and unrecognised statuses are available under the separate “Disputed / other” filter rather than being silently treated as completed. Its empty state distinguishes a tracker with no records from a filter with no matches and announces the latter as a status update.
