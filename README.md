# PulseAI

AI and tech news portal for busy professionals. Next.js (pages router) on Vercel, Supabase for data,
Gemini for the "why it matters" summaries, Resend for email, Razorpay for PulseAI Pro subscriptions.

## How it works

- `/` is a statically generated page that revalidates every 30 minutes. It merges RSS feeds (`data/feeds.js`)
  with the daily Pulse takes stored in Supabase (`pulse_takes`).
- Daily crons (`vercel.json`, all protected by `CRON_SECRET`): four `generate-pulse` calls, one per category,
  then `send-daily-newsletter` at 03:30 UTC (09:00 IST).
- `POST /api/razorpay-webhook` turns Razorpay subscription events into `subscribers.is_premium`.

## Setup

1. `cp .env.example .env.local` and fill it in (see comments in the file).
2. Run `supabase/launch-migration.sql` in the Supabase SQL editor. It adds columns and locks the tables to server-only access.
3. In Razorpay, add a webhook to `https://YOUR-DOMAIN/api/razorpay-webhook` with the `subscription.*` events and the same secret as `RAZORPAY_WEBHOOK_SECRET`.
4. Verify your sending domain in Resend and set `NEWSLETTER_FROM`.
5. `npm install && npm run dev`

## Trigger jobs by hand

```bash
curl -H "Authorization: Bearer $CRON_SECRET" "https://YOUR-DOMAIN/api/cron/generate-pulse?category=Models"
curl -H "Authorization: Bearer $CRON_SECRET" "https://YOUR-DOMAIN/api/send-newsletter"
```

## Known gaps

- Sign-in is passwordless: members get an emailed 15-minute link, then a 30-day `HttpOnly` cookie. Deep Dive text is
  rendered on the server only for active members. Archive stories on `/article/...` come from public RSS, so their
  paywall is a soft one.
- `Content-Security-Policy` ships in report-only mode; enforce it after a clean week (see `next.config.js`).
