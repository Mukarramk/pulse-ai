# PulseAI dependency security review

**Review date:** 2026-12-26  
**Scope:** Locked npm dependency tree on `feat/pulseai-trackers-automation`  
**Evidence:** GitHub Actions run 51909428637, Node.js 24.24.0, npm 11.21.3

## Audit result

`npm audit --json` reported 5 high-severity package findings, 0 critical, 0 moderate and 0 low. These are package-level findings concentrated in the Resend email SDK dependency tree, not five independent direct dependencies.

Locked versions observed:
- `resend@4.8.0` (direct dependency; package.json range is `^4.0.0`)
- `@react-email/render@1.1.2`
- `html-to-text@9.0.5`
- `htmlparser2@8.0.2`
- `domutils@3.2.2`

The audit paths are rooted at `node_modules/resend`, with transitive findings through `@react-email/render`, `html-to-text`, `htmlparser2` and `domutils`. npm reports a remediation candidate of `resend@6.51.2`, which is a major-version update from the locked v4 release.

## Advisory context

The high-severity `domutils` advisories include:
- [GHSA-42h4-gpjh-8xhf](https://github.com/advisories/GHSA-42h4-gpjh-8xhf): inefficient processing in `removeSubsets()`; affected through 4.0.2, fixed in 4.1.0.
- [GHSA-67qx-9g9r-35qr](https://github.com/advisories/GHSA-67qx-9g9r-35qr): nested RSS/Atom feed items can cause excessive media-object allocation in `getFeed()`; affected through 4.0.2, fixed in 4.1.0.

The package audit also marks the dependent `htmlparser2`, `html-to-text`, `@react-email/render` and `resend` nodes because they resolve the affected chain. Review the advisory's actual call-path applicability before describing the production app as exploitable.

## PulseAI exposure assessment

Resend is used server-side by:
- newsletter confirmation and welcome email handlers;
- sign-in link delivery;
- daily newsletter delivery, including the batch endpoint.

Current application code passes generated HTML strings to `resend.emails.send()` and `resend.batch.send()`; it does not directly call React Email rendering or domutils feed parsing. This narrows the apparent direct exposure, but does not justify ignoring the audit finding. Confirm the exact v4 SDK call graph and the v6 package tree before making a final exploitability statement.

## Remediation decision

Do not run `npm audit fix --force` and do not apply a blanket override. The automated fix candidate requires a major Resend upgrade. Before adopting it:
1. Review Resend v6 release notes and the exact resolved dependency tree.
2. Update Resend only on an isolated branch and regenerate the lockfile using the supported npm toolchain.
3. Add mocked tests for confirmation, login and welcome sends.
4. Test newsletter batch success, partial validation failures, idempotency and the one-by-one fallback against the v6 response shape.
5. Run build, unit tests and a non-production email-provider test with a restricted test key.
6. Do not change production secrets, provider settings or send real subscriber emails as part of CI.

No package versions or lockfile entries were changed during this review. Production email behavior remains unchanged pending that compatibility work.
