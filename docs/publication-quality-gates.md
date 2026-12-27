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

## Standing automatic sending

The production cron supports a standing authorization through the production-only Vercel environment variable `PULSEAI_NEWSLETTER_AUTO_SEND=true`. When enabled, routine daily editions do not require a new date-specific approval. This authorization does not bypass any quality or delivery check.

If the flag is absent or is not exactly `true`, the legacy one-edition approval remains in force: `PULSEAI_NEWSLETTER_APPROVED_DATE` must equal the current India publication date (YYYY-MM-DD).

Automatic sending remains blocked unless `NEWSLETTER_FROM` is configured as a sender address on `pulseaibrief.com`. That domain and sender identity must also be verified in Resend. The code rejects the Resend onboarding test sender and any other domain. Resend remains the final authority on sender verification and delivery acceptance.

## Automatic fail-closed conditions

The newsletter is skipped and the owner alerted when:
- any category is missing, duplicated, stale or unverifiable;
- any take is older than 26 hours or its source story is older than 72 hours;
- the sender address is missing or is not on `pulseaibrief.com`;
- Resend rejects delivery, or delivery is partial or otherwise skipped; or
- the cron encounters an unexpected error.

No approval flag overrides these checks. The cron remains protected by the existing CRON_SECRET requirement, and subscriber confirmation, unsubscribe handling and batching remain in the existing send implementation.

## Editorial quality

The Gemini newsroom prompt requires source-grounded claims and explicitly distinguishes company recommendations from existing law or policy. This is an automated safeguard, not a substitute for source-level verification. If the sources or claims cannot be verified, refresh or block the edition rather than sending it.

## Verification

Run `npm test` to exercise the publication preflight's freshness, completeness, archive-verification, sender-configuration and approval-mode rules.
