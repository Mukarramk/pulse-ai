# Speed and layout check (30 December 2026)

## Method
Local production build of `main`, measured in Chromium emulating a Pixel 7 with a 4x slower CPU.
`next/font` was removed from the throwaway copy and all external requests were blocked, so web
fonts, third-party images, Supabase stories and analytics are **not** part of these figures.
They are a lab comparison, not real-visitor Core Web Vitals.

## Finding
Home page layout shift (CLS): 0.160 on the phone profile, 0.061 on a 1366px desktop.
Google treats up to 0.1 as good. Cause: the "From the publisher" box in `AdSlot` rendered only
after `/api/check-premium` answered, pushing the headline and signup form down.
The other six pages tested measured 0.000.

## Fix
`components/AdSlot.js` now renders the house and sponsor boxes in the server HTML, invisible until
membership is known. Home page CLS measured 0.000 on both profiles afterwards.

Trade-off: a Pro member never sees the box, but the space closes up once membership is confirmed.

## Still open
- Google AdSense slots (not switched on in this test) have their own timing; re-check when enabled.
- Real-visitor figures: Search Console > Core Web Vitals, or PageSpeed Insights on the live site.

## PageSpeed Insights, live home page (30 December 2026, before this change)
| | Mobile | Desktop |
|---|---|---|
| Performance | 92 | 99 |
| Accessibility | 93 | 93 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |
| CLS | 0.18 | 0.066 |

Accessibility items fixed alongside the layout shift:
- `<html>` had no `lang` attribute: added `pages/_document.js` (`en-IN`).
- Low contrast grey `#78756E` (4.03 to 4.36 to 1) replaced with `#6B6860` in `styles/globals.css`.
- Four identical "Read Story" links: each now has its story title in an `aria-label`.

Image delivery savings (119 KiB mobile, 238 KiB desktop) were not changed.
