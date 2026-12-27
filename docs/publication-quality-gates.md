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

## Editorial quality

The Gemini newsroom prompt requires source-grounded claims and explicitly distinguishes company recommendations from existing law or policy. This is an automated safeguard, not a substitute for human fact-checking. The final editorial approval remains with PulseAI.

## Verification

Run `npm test` to exercise the publication preflight's freshness, completeness and archive-verification rules.
