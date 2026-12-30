# Email library update (30 December 2026)

`resend` 4.8.0 to 6.51.2. Removes the `@react-email/render` > `html-to-text` > `htmlparser2` >
`domutils` chain, which carried the open Dependabot alerts. The site never used React email
rendering. `npm audit` afterwards: 0 vulnerabilities.

## Compatibility check
Single and batch sends were recorded with both versions against a stubbed network. URLs, message
bodies and idempotency keys were identical, as were the returned results for the stubbed replies.
One difference, in headers:
- Batch sends now pass `x-batch-validation`. `lib/newsletter.js` already asked for `permissive`,
  which the old version silently ignored (the server default, strict, applied). Now one rejected
  address is reported and the rest of the batch still sends. `readBatchResult` already handles
  that reply shape.

No real email was sent during testing.

## After merging
Check the next daily newsletter arrives, and test one sign-up confirmation.
