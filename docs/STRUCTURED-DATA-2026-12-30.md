# Structured data and indexing check, 30 December 2026

## Healthy
- robots.txt allows the site, blocks /api/ and points to the sitemap; the live domain sends no noindex header.
- Sign-in, confirm and unsubscribe pages are noindex. Preview deployments are noindex.

## Fixed
- Named writers were marked up as organisations; they are now people (`lib/schema.js`).
- Publisher details are the same on every page type and include a logo.
- Reviews and editorials had no image in structured data; reviews also lacked the page address.
- Story descriptions were cut mid-word; they now end at a whole word.
- Story addresses containing "=" differed between sitemap and canonical tag.
- The sitemap listed empty Guest Post and Interviews pages, and would have listed draft editorials.

## To check later
- Run a few pages through Google's Rich Results Test.
- Review Search Console page indexing once exports are available.
