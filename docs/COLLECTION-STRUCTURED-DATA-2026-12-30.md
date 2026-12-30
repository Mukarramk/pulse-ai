# Collection structured data — 30 December 2026

## Scope
Added reusable Schema.org `CollectionPage` and `ItemList` JSON-LD to the Topics index, individual topic archives, Blog index, Deep Dives index, and Editorial archive.

## Data integrity
- List entries are generated from the same data arrays rendered on each page.
- Topic archive entries use the exact curated PulseAI story URLs displayed in the archive.
- Empty lists are represented as an empty `ItemList` with `numberOfItems: 0`; no placeholder content is invented.
- JSON-LD serialization escapes less-than characters to prevent content from terminating the script element.
- Individual article pages retain their existing Article schema; no duplicate Article schema was added.

## Validation
- Added unit tests for collection shape, item count/position, empty lists, and safe serialization.
- Production is unchanged. This branch is intended for preview validation only.

## Not included
- No image alt-text changes: visual inspection of each remote story image is still required.
- No CSP changes, payment tests, subscription actions, or published article edits.
