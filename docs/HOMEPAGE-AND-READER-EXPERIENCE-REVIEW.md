# PulseAI — Homepage and Reader Experience Review

**Scope:** source review of `pages/index.js`, `pages/blog/index.js`, `pages/deep-dives/index.js`, `pages/_app.js`, and `styles/globals.css` on `launch-fixes`. This is not a live browser/accessibility certification.

## 1. What is already working in the product direction

- The homepage has a clear audience promise: AI and technology coverage for busy professionals.
- The four Pulse categories create a recognisable editorial structure: Models, Tools, Money, Policy.
- Role-specific explanations (Engineer, Product Manager, Founder) add a useful point of differentiation.
- The Daily Pulse cards distinguish a short explanation from the linked original story.
- The homepage supports category filtering, incremental story loading, and an audio readout.
- Newsletter signup uses a labelled email input, honeypot field, visible success/error messaging, and a confirmation flow.
- Pricing is visible on the homepage and localised for India.
- The code includes a skip link, semantic main/section/article elements, navigation labels, pressed states for category/role controls, and reduced-motion CSS.
- The Blog and Deep Dives have separate route families and Markdown-backed content.

## 2. Highest-value experience improvements

### P1 — Establish a consistent publication-wide header and footer

At present the homepage, Blog and Deep Dives each implement their own header. The homepage nav has Deep Dives, Blog, Pro and Sign in; the Blog and Deep Dives headers are more limited. A shared layout component would make navigation predictable and allow new About, Contact, Editorial and Editorial Policy routes to be added once.

Suggested primary nav:
- Daily Pulse (homepage or dedicated dated edition route)
- Deep Dives
- Editorial
- Blog
- About

Suggested secondary/footer links:
- Contact
- Editorial Policy
- Privacy
- Terms
- Refunds
- Sign in / Pro

Do not overload the top navigation. On mobile, use a tested compact menu or a controlled wrapped layout with clear tap targets.

### P1 — Clarify the difference between the content products

Use short, consistent descriptions:
- Daily Pulse: today's selected stories and concise "why it matters".
- Editorial: the monthly Editor-in-Chief perspective.
- Guest Blog: contributor-led articles.
- Deep Dives: premium long-form analysis.

This distinction should appear on section landing pages and article bylines, not only in navigation labels.

### P1 — Improve the homepage's publication identity

The current homepage hero explains the audience and time promise, but not the editorial method. Add a compact trust statement explaining:
- what is curated and what is original;
- how PulseAI selects stories;
- that summaries link to original publishers;
- how readers can submit corrections or tips.

Use only operational claims that the team can consistently honour.

### P1 — Make dates and freshness explicit

The homepage says "Updated through the day" while the Pulse takes are generated on a daily schedule and the article feed refreshes every 30 minutes. Avoid ambiguous freshness language. Show a clear edition date/time and the last refresh time separately. Use Asia/Kolkata consistently if that is the official publication timezone.

### P1 — Improve article reading experience

For Blog and Deep Dives:
- Add a readable article measure (roughly 65–75 characters per line on desktop).
- Improve heading hierarchy, paragraph spacing, list/table styles, blockquotes, source notes, and inline links.
- Add a visible table of contents for long articles when headings justify it.
- Add author, publication date, last-updated date, reading time, and related articles only when those values are accurate.
- Add visible source/citation sections for evidence-heavy content.
- Keep member-only body content server-gated; do not send premium article text to a non-member browser.
- Ensure mobile font sizes and line lengths remain comfortable.

### P2 — Add article discovery and return paths

- Add "Related reading" based on editorially chosen tags/relationships rather than arbitrary keyword overlap.
- Add topic links only after topic hubs have unique introductions and a useful set of articles.
- Add previous/next navigation for serial or related Deep Dives where appropriate.
- Give readers a clear return path from story pages to the relevant section.
- Do not fabricate related articles when no meaningful match exists.

### P2 — Refine newsletter conversion

- Keep the primary signup near the top of the homepage.
- Explain frequency, content, and unsubscribe expectations close to the field.
- Avoid duplicate signup blocks competing with one another; the footer form can remain but should not dominate.
- Preserve the double-opt-in flow and do not imply a subscription is active before confirmation.
- Ensure errors are announced accessibly and the email input retains its value on recoverable errors.

### P2 — Accessibility and interaction details

- Verify keyboard focus visibility for every link, button, tab, and form field.
- Verify tab controls are not incorrectly presented as ARIA tabs unless full tab keyboard behaviour is implemented; current category controls are better treated as pressed filter buttons.
- Provide a visible pause/stop control for speech synthesis after playback begins; ensure the button's state and accessible name change.
- Check that audio playback is not triggered unexpectedly and that browser speech errors are handled gracefully.
- Ensure image alt text describes meaningful editorial images; decorative thumbnails should remain empty-alt.
- Confirm the cookie consent banner is keyboard-operable, does not trap focus, and has a clear privacy explanation.
- Test 320px wide screens, landscape phones, tablets, and large desktops.
- Test zoom to 200% and reduced motion.
- Verify colour contrast for muted text, badges, button states, and category colours.

## 3. Visual design direction

Retain the current clean light publication aesthetic rather than introducing a dramatic redesign. Strengthen it through a consistent design system:

- **Typography:** use a distinctive editorial display face for headlines paired with a highly legible sans-serif for UI and body text. Keep body copy comfortably sized and avoid excessive bold weights.
- **Spacing:** define a consistent spacing scale and use more breathing room between editorial sections.
- **Grid:** use a strong lead-story layout for the most important story, followed by a balanced card grid. Avoid every story having identical visual priority.
- **Colour:** retain restrained blue as the main interaction accent; use category colours consistently and ensure accessible contrast.
- **Cards:** align metadata, titles and summaries; use consistent image ratios and avoid layout shifts.
- **Motion:** use subtle hover/focus transitions only; respect reduced-motion preferences.
- **Mobile:** prioritise reading and navigation; avoid forcing desktop card density onto small screens.

## 4. Content and image handling cautions

- RSS image URLs come from external publishers. Validate protocols and consider remote image failure, tracking/privacy implications, and layout stability.
- RSS descriptions may contain publisher HTML. Keep them rendered as text unless a sanitisation policy is explicitly implemented.
- Do not hotlink images in ways that violate publisher terms or rights. Prefer permitted thumbnails or no image.
- Never copy full RSS article bodies and present them as PulseAI-authored work.
- Use original imagery or properly licensed assets for PulseAI authored Editorial and Deep Dive pages.
- Do not create author portraits or credentials that imply a real person without approval.

## 5. Suggested implementation order

1. Shared site layout/header/footer and mobile navigation.
2. Permanent page shells for About, Contact, Editorial and Editorial Policy, using approved factual copy before publication.
3. Consistent section introductions and clear Editorial vs Guest Blog distinction.
4. Article typography and long-form components.
5. Homepage lead-story hierarchy, date/freshness display, and trust explanation.
6. Accessibility improvements including focus states and audio controls.
7. Related reading and topic discovery after content taxonomy exists.
8. Browser-based mobile and accessibility regression tests.

## 6. What cannot be certified from source inspection alone

- Actual visual quality across browsers and devices.
- Screen-reader behaviour and keyboard usability in a running build.
- Lighthouse/Core Web Vitals performance.
- Consent behaviour with actual analytics network requests.
- Correctness of live prices and Razorpay plan configuration.
- Email rendering across major clients.
- Real production navigation, metadata and crawl output.

These require a controlled preview and owner-side provider access before release.
