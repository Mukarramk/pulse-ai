# Publishing on PulseAI without the owner

For Vanita. Blogs, editorials, deep dives and reviews go live once the automatic check passes.

## One time
Open https://github.com/Mukarramk/pulse-ai while signed in as Vanita-PulseAI and press **Fork**.

## Each article
1. In your copy, press **Sync fork**.
2. Press **Add file > Create new file** and name it, using small letters and hyphens:
   - Blog: `posts/my-title.md`
   - Deep dive: `posts/deep-dives/my-title.md`
   - Review: `posts/reviews/my-title.md`
   - Editorial: `posts/editorials/my-title.md`
3. Paste the article, starting with the details below, and press **Commit changes**.
4. Images (PNG, JPG or WebP, under 5 MB) go in `public/images/`.
5. Press **Contribute > Open pull request**, tick all four boxes, and press **Create pull request**.

It goes live in a few minutes. If it does not, a comment on the pull request says what to fix.

## Details at the top (blog, deep dive, review)
```
---
title: "Headline"
seoTitle: "Headline for search | PulseAI"
seoDescription: "One or two sentences for search results."
date: "2027-01-01"
dateModified: "2027-01-01"
author: "Vanita Ghumnani"
excerpt: "Short summary."
topic: "policy"          # models, tools, business or policy
---
```
Deep dives also need `premium: true` or `premium: false`. Reviews also need `productType` and `method`,
and must follow `docs/reviews-editorial-guidelines.md`.

## Details at the top (editorial)
```
---
title: "Headline"
date: "2027-01-31"
author: "Vanita Ghumnani"
excerpt: "Short summary."
status: "published"      # or "draft"
---
```
**A published editorial is emailed to every confirmed subscriber and cannot be recalled.** One per month.

## What the check enforces
Required details, minimum length, sources, no placeholder text, original publication date kept, no repeat
of our own articles, and a site that still builds.

It cannot tell whether writing was copied from another website or how it was written. The four boxes are
your confirmation of that.

## What waits for the owner
Deleting or renaming, interviews, guest posts, any other file, and anything the check refuses.

## Owner: one-time setup, in this order
1. Ask Vanita to approve the pull request that adds this guide (you cannot approve your own), then merge it.
2. Settings > Collaborators: remove `Vanita-PulseAI`. Until then the limits above are not a real barrier.
3. Settings > Actions > General > Workflow permissions: tick **Allow GitHub Actions to create and approve pull requests**.
4. Run one test article and one forbidden change before relying on it.

To stop direct publishing at any time, disable the **Publish articles** workflow in the Actions tab.
