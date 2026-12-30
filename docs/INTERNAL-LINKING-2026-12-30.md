# Internal linking, 30 December 2026

## Found
- "Keep reading" offered only the three newest reviews and blog posts, so older pieces and every deep dive were rarely or never suggested.
- Deep dives linked only to others in their own series.
- Topic pages listed curated news but none of our own analysis.
- Story pages did not link to their topic page.

## Changed
- `lib/topics.js`: which of our pieces belong to which topic. Add new pieces here (a test fails if one is missing).
- "Keep reading" now covers deep dives, prefers the same topic, and always includes the next older piece so each page gets a link.
- Topic pages show "PulseAI analysis on this topic". Story pages link to their topic page.
- No article or editorial text was edited.

## Left
- Editorial letters have no "Keep reading" list (needs approval to change published editorial pages).
- A few in-text links inside articles would help further; these need text edits and approval.
