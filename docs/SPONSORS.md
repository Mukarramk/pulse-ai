# Sponsors

Booked sponsors live in `data/sponsors.json`. Edit it on GitHub (pencil icon) or locally, commit, and the
next deploy shows the change on the site and in the newsletter. No ad network is involved.

```json
{
  "sponsors": [
    {
      "id": "acme-jan",
      "name": "Acme",
      "tagline": "One line about Acme, 140 characters at most.",
      "url": "https://acme.example/pulseai",
      "logo": "https://acme.example/logo.png",
      "cta": "Try Acme",
      "slots": ["leaderboard", "newsletter"],
      "start": "2027-01-05",
      "end": "2027-02-01"
    }
  ]
}
```

- **slots:** `leaderboard` (under the homepage header), `inline` (between homepage stories), `article`
  (after an article), `newsletter` (top of the daily email).
- **Dates** are India dates. `start` is the first day it shows; `end` is the first day it no longer shows.
- **One sponsor per slot.** If two overlap, the one that starts first wins.
- **Rules enforced by the code:** the link must be `https`, name and tagline are required, anything else is
  ignored. Free readers see the sponsor labelled "Sponsored"; Pro members never see sponsors.
- **Tracking:** links get `utm_source=pulseai&utm_medium=sponsor&utm_campaign=<id>&utm_content=<slot>`.
- When no sponsor is booked, the leaderboard shows the Abeda Digital promotion and the newsletter shows
  the "Want to sponsor PulseAI?" box.

Audience numbers on `/advertise` come from `data/audience.json`. Leave a value as `null` to hide it; fill
in `subscribers`, `openRatePercent`, `monthlyVisitors` and `asOf` (for example `"December 2026"`) once
you have real figures. Never enter estimates.
