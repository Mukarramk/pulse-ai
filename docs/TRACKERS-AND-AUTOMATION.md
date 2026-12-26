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


## Security hardening baseline

The tracker intake workflow separates unprivileged discovery from the write-enabled editorial-PR step. Repository-wide workflow permissions default to read-only; only the PR job receives contents and pull-request write permissions. Candidate JSON crosses the job boundary as a short-lived artifact and is schema-checked before Git operations. The write-enabled job does not execute candidate content as code.

The workflow checks out source with persisted credentials disabled. GitHub CLI supplies Git authentication through its credential helper; the workflow does not embed the token in the remote URL. Third-party Actions are pinned to reviewed commit SHAs.

Feed retrieval uses HTTPS only, exact host allow-lists, manual redirect handling with a three-hop cap, a 15-second timeout and a 1 MiB response limit. Redirect destinations are revalidated before requesting them. Item URLs are resolved and validated against the same source allow-list. Invalid publication dates are rejected rather than silently treated as current. Candidate files are bounded and remain explicitly unpublished and unapproved.

Public tracker validation requires a real calendar date and an HTTPS URL on the maintained primary-source host allow-list. This is a technical gate, not proof that a source document supports every editorial claim; a human editor must still open and verify the primary document.

Run `npm test`, `node scripts/validate-trackers.js` and `node scripts/validate-tracker-inbox.js` during review. Tests cover URL allow-list boundaries, credentials, ports, malformed dates and URL normalization. No AI model, public publishing permission, production credential or database access is added by this hardening change.

## Remaining review items

- Confirm the exact source-host allow-list whenever feeds or public primary sources are added.
- Review GitHub repository rulesets and Vercel preview protection separately; this code change does not modify either setting.
- Test the workflow in an isolated preview/Actions run before considering merge.
- The candidate artifact must include a discovery manifest so a valid zero-candidate run is distinguishable from a missing or failed artifact; artifact download failures must fail closed.

- Discovery must fail closed if any configured source feed fails or if no feeds are configured. A partial scan must never produce a successful zero-candidate manifest; this is enforced by `scripts/tracker-intake-status.js` and its regression tests.
- Candidate validation must use the shared primary-source host allow-list and validate provenance fields and timestamps.
- The write-enabled job must check out the existing intake branch before adding artifact candidates. New candidate files are added only when their stable ID is absent; do not commit candidates on `main` and then merge them into an intake branch, which can create add/add conflicts on repeated runs. The copy operation is implemented in `scripts/merge-tracker-candidates.js` with regression tests for repeat runs, missing candidate directories, invalid names and symlinks.
- Keep AI-assisted evidence extraction, independent verification and dedicated tracker-alert subscriptions as separate future work items; none is implied by this intake hardening.


## Additional workflow trust and candidate identity controls

The scheduled/manual discovery job is restricted to the `main` ref. A `workflow_dispatch` request targeting another branch must skip the discovery job and therefore cannot reach the write-enabled editorial PR job. Candidate IDs are recomputed as the first 20 hexadecimal characters of SHA-256 over the canonical HTTPS source URL; matching only the filename and embedded ID is insufficient. These checks complement, rather than replace, the source-host allow-list and editorial approval requirements.
