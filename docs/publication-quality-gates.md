# PulseAI publication quality gates

## Daily newsletter preflight

The daily email must not send unless all four editorial categories are present: Models, Tools, Money and Policy.

Before sending, the cron checks each category take against its permanent `pulse_articles` archive record. It blocks the edition when:
- a category is missing or duplicated;
- a take was not generated within the last 26 hours;
- the underlying source story is older than 72 hours;
- the source story is missing from the archive or has no verifiable publication timestamp; or
- a publication timestamp is materially in the future.

A fresh generation timestamp does not make an old RSS story current. The preflight is deliberately fail-closed and alerts the site owner when it blocks an edition.

## Human approval

The production cron also requires the Vercel environment variable `PULSEAI_NEWSLETTER_APPROVED_DATE` to equal the current publication date in India (YYYY-MM-DD). This is a one-edition approval: yesterday's value cannot approve today's email. Set the value only after the issue has been reviewed and approved; update it for each publication date. If it is absent or does not match, the email is not sent and the owner is alerted.

## Editorial quality

The Gemini newsroom prompt requires source-grounded claims and explicitly distinguishes company recommendations from existing law or policy. This is an automated safeguard, not a substitute for human fact-checking.

## Verification

Run `npm test` to exercise the publication preflight's freshness, completeness, archive-verification and date-approval rules.
