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
