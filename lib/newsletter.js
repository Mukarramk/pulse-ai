const { createClient } = require('@supabase/supabase-js')
const { Resend } = require('resend')
const { SITE_URL, CONTACT_EMAIL } = require('./site')
const { escapeHtml, safeUrl, unsubscribeUrl, normalizeEmail } = require('./email-utils')
const { activeSponsor, trackedUrl } = require('./sponsors')

const BATCH_SIZE = 100 // Resend batch API limit
const MAX_TAKE_AGE_MS = 26 * 60 * 60 * 1000 // refuse to send content older than 26h
const SEND_BUDGET_MS = 40 * 1000 // stop one-by-one fallback sends well inside the 60s function limit

// Set NEWSLETTER_FROM to an address on a domain verified in Resend, e.g.
// "PulseAI <daily@yourdomain.com>". The default only delivers to your own Resend account email.
const FROM = process.env.NEWSLETTER_FROM || 'PulseAI <onboarding@resend.dev>'
const REPLY_TO = process.env.NEWSLETTER_REPLY_TO || CONTACT_EMAIL

const CATEGORY_COLORS = {
  Models: { bg: '#eff6ff', text: '#2563eb' },
  Tools: { bg: '#ecfdf5', text: '#059669' },
  Money: { bg: '#fef3c7', text: '#d97706' },
  Policy: { bg: '#fce7f3', text: '#be185d' },
}
const CATEGORY_ORDER = ['Models', 'Tools', 'Money', 'Policy']

function buildPulseHtml(takes, utm) {
  const sorted = [...takes].sort(
    (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
  )
  return sorted
    .map((item, i) => {
      const last = i === sorted.length - 1
      const colors = CATEGORY_COLORS[item.category] || { bg: '#f3f4f6', text: '#374151' }
      const internalLink = `${SITE_URL}/article/${encodeURIComponent(item.article_id)}?${utm}`
      const imageUrl = safeUrl(item.image_url)

      const imageBlock = imageUrl
        ? `<img src="${escapeHtml(imageUrl)}" alt="" style="width: 100%; height: 200px; object-fit: cover; border-radius: 10px; display: block; margin: 0 0 18px 0;" />`
        : ''

      return `
        <div style="margin-bottom: ${last ? '12px' : '40px'}; padding-bottom: ${last ? '12px' : '40px'}; border-bottom: ${last ? 'none' : '1px solid #eaeaea'};">
          <div style="display: inline-block; background: ${colors.bg}; color: ${colors.text}; font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 5px 11px; border-radius: 5px; margin-bottom: 14px; letter-spacing: 0.05em;">
            ${escapeHtml(item.category)}
          </div>
          ${imageBlock}
          <h2 style="font-size: 21px; font-weight: 700; line-height: 1.35; margin: 0 0 16px 0; color: #0a0a0a; letter-spacing: -0.01em;">
            ${escapeHtml(item.article_title)}
          </h2>
          <div style="background: #f8fafc; border-left: 3px solid #2563eb; padding: 16px 18px; border-radius: 8px; margin-bottom: 18px;">
            <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #2563eb; margin-bottom: 6px; letter-spacing: 0.08em;">Why it matters</div>
            <p style="font-size: 14px; line-height: 1.65; color: #333; margin: 0;">${escapeHtml(item.take_email || item.take)}</p>
          </div>
          <div style="font-size: 14px; line-height: 1.8;">
            <a href="${escapeHtml(internalLink)}" style="color: #2563eb; font-weight: 700; text-decoration: none;">Read on PulseAI →</a>
          </div>
        </div>`
    })
    .join('')
}

function buildEmailHtml({ dateStr, pulseHtml, utm, unsubscribeLink, isPremium = false }) {
  const mailto = `mailto:partnerships@pulseaibrief.com?subject=Sponsoring%20PulseAI`
  const booked = isPremium ? null : activeSponsor('newsletter')
  const bookedHtml = booked ? `<div style="border: 1px solid #e5e7eb; border-radius: 12px; padding: 18px 20px; margin: 0 0 32px 0;">
        <div style="font-size: 11px; font-weight: 800; color: #888; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 8px;">Sponsored</div>
        <div style="font-size: 16px; font-weight: 800; color: #0a0a0a; margin: 0 0 4px 0;">${escapeHtml(booked.name)}</div>
        <p style="font-size: 14px; line-height: 1.6; color: #555; margin: 0 0 12px 0;">${escapeHtml(booked.tagline)}</p>
        <a href="${escapeHtml(trackedUrl(booked, 'newsletter'))}" rel="sponsored" style="color: #2563eb; font-weight: 700; text-decoration: none; font-size: 14px;">${escapeHtml(booked.cta)} →</a>
      </div>` : ''
  const sponsorHtml = (isPremium || booked) ? '' : `<div style="background: linear-gradient(135deg, #f0f4ff, #faf5ff); border: 1px solid #e5e7eb; border-radius: 14px; padding: 28px; margin: 40px 0 32px 0; text-align: center;">
        <h3 style="font-size: 17px; font-weight: 800; margin: 0 0 8px 0; color: #0a0a0a;">Want to sponsor PulseAI?</h3>
        <p style="font-size: 14px; line-height: 1.6; color: #666; margin: 0 0 16px 0;">Reach busy engineers, PMs, and founders. Just reply to this email.</p>
        <a href="${mailto}" style="display: inline-block; background: #0a0a0a; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 14px;">Get in touch →</a>
      </div>`
  const proHtml = isPremium ? '' : `<div style="background: #ffffff; border: 2px solid #2563eb; border-radius: 14px; padding: 24px; margin: 0 0 32px 0; text-align: center;">
        <div style="font-size: 11px; font-weight: 800; color: #2563eb; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 8px;">PulseAI Pro</div>
        <h3 style="font-size: 17px; font-weight: 800; margin: 0 0 8px 0; color: #0a0a0a;">Go deeper with PulseAI Pro</h3>
        <p style="font-size: 14px; line-height: 1.6; color: #666; margin: 0 0 16px 0;">Ad-free newsletter and Deep Dives. 1-month free trial.</p>
        <a href="${SITE_URL}/#pricing" style="display: inline-block; background: #2563eb; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 14px;">Start Free Trial →</a>
      </div>`
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #fafafa; margin: 0; padding: 0;">
  <div style="max-width: 620px; margin: 0 auto; background: #ffffff;">
    <div style="background: linear-gradient(135deg, #2563eb, #7c3aed); padding: 28px 32px; text-align: center;">
      <div style="font-size: 26px; font-weight: 800; letter-spacing: -0.03em; color: #ffffff;">PulseAI</div>
      <div style="font-size: 13px; color: rgba(255,255,255,0.85); margin-top: 6px;">${escapeHtml(dateStr)}</div>
    </div>
    <div style="padding: 40px 32px;">
      <h1 style="font-size: 26px; font-weight: 800; line-height: 1.3; margin: 0 0 8px 0; color: #0a0a0a; letter-spacing: -0.02em;">Your Daily Pulse</h1>
      <p style="font-size: 15px; line-height: 1.6; color: #666; margin: 0 0 36px 0;">The most important AI &amp; tech stories for busy professionals — in 5 minutes.</p>
      ${bookedHtml}
      ${pulseHtml}
      ${sponsorHtml}
      ${proHtml}
      <div style="padding-top: 24px; border-top: 1px solid #eaeaea; text-align: center;">
        <p style="font-size: 12px; color: #999; line-height: 1.6; margin: 0 0 8px 0;">PulseAI provides independently written news summaries and analysis.<br/>Original sources are credited on each PulseAI story page.</p>
        <p style="font-size: 12px; color: #999; margin: 0 0 8px 0;">
          <a href="${SITE_URL}?${utm}" style="color: #999; text-decoration: underline;">Visit the website</a>
          <span style="margin: 0 6px;">·</span>
          <a href="${SITE_URL}/blog" style="color: #999; text-decoration: underline;">Read the blog</a>
        </p>
        <p style="font-size: 11px; color: #bbb; margin: 0 0 8px 0;">
          <a href="${SITE_URL}/terms" style="color: #bbb;">Terms</a>
          · <a href="${SITE_URL}/privacy" style="color: #bbb;">Privacy</a>
          · <a href="${SITE_URL}/refund" style="color: #bbb;">Refunds</a>
        </p>
        <p style="font-size: 11px; color: #bbb; margin: 0;"><a href="${escapeHtml(unsubscribeLink)}" style="color: #bbb; text-decoration: underline;">Unsubscribe</a></p>
      </div>
    </div>
  </div>
</body>
</html>`
}

/**
 * Builds and sends today's newsletter. Returns a plain summary object and
 * never includes subscriber addresses in it.
 */
async function sendDailyNewsletter() {
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
  const resend = new Resend(process.env.RESEND_API_KEY)

  const { data: takes, error: takesError } = await supabase.from('pulse_takes').select('*')
  if (takesError) throw new Error(`pulse_takes query failed: ${takesError.message}`)
  if (!takes || takes.length === 0) return { status: 'skipped', reason: 'no pulse data' }

  const newest = Math.max(...takes.map(t => new Date(t.generated_at).getTime() || 0))
  if (Date.now() - newest > MAX_TAKE_AGE_MS) {
    return { status: 'skipped', reason: 'pulse content is stale (generation cron may have failed)' }
  }

  const { data: subscribers, error: subError } = await supabase.from('subscribers').select('email, is_premium').not('confirmed_at', 'is', null)
  if (subError) throw new Error(`subscribers query failed: ${subError.message}`)
  if (!subscribers || subscribers.length === 0) return { status: 'skipped', reason: 'no subscribers' }

  const now = new Date()
  const dateStr = now.toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Kolkata',
  })
  const dayKey = now.toISOString().slice(0, 10)
  const utm = 'utm_source=newsletter&utm_medium=email&utm_campaign=daily'
  const pulseHtml = buildPulseHtml(takes, utm)

  // Drop addresses Resend would reject outright (malformed, or reserved test domains such as
  // example.com). They are counted, never sent, and never listed in the result.
  const recipients = []
  let skippedInvalid = 0
  for (const sub of subscribers) {
    const email = sendableEmail(sub.email)
    if (email) recipients.push({ email, is_premium: sub.is_premium })
    else skippedInvalid += 1
  }
  if (recipients.length === 0) return { status: 'skipped', reason: 'no valid subscribers', skippedInvalid }

  const deadline = Date.now() + SEND_BUDGET_MS
  let sent = 0
  let failed = 0
  const errors = []

  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const chunk = recipients.slice(i, i + BATCH_SIZE)
    const payload = chunk.map(sub => {
      const link = unsubscribeUrl(sub.email)
      return {
        from: FROM,
        to: sub.email,
        replyTo: REPLY_TO,
        subject: `PulseAI Daily — ${dateStr}`,
        html: buildEmailHtml({ dateStr, pulseHtml, utm, unsubscribeLink: link, isPremium: sub.is_premium === true }),
        headers: {
          'List-Unsubscribe': `<${link}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      }
    })

    const result = await sendChunk(resend, payload, { dayKey, batchIndex: i / BATCH_SIZE, deadline })
    sent += result.sent
    failed += result.failed
    errors.push(...result.errors)
  }

  // Never report 'ok' unless something was actually sent and nothing failed.
  const status = failed === 0 && sent > 0 ? 'ok' : 'partial'
  return { status, sent, failed, skippedInvalid, errors: [...new Set(errors)].slice(0, 3) }
}

const RESERVED_DOMAINS = /(^|\.)(example\.(com|net|org)|localhost)$|\.(test|invalid|example|localdomain)$/i

// Returns a normalised address, or null if Resend would refuse it.
function sendableEmail(value) {
  const email = normalizeEmail(value)
  if (!email) return null
  return RESERVED_DOMAINS.test(email.split('@')[1]) ? null : email
}

function readBatchResult(res) {
  // resend v4 returns { data: { data: [{ id }] }, error } and does not throw on API errors.
  // Newer versions may return { data: [{ id }], errors: [...] } in permissive mode.
  const ids = Array.isArray(res?.data?.data) ? res.data.data : Array.isArray(res?.data) ? res.data : []
  const itemErrors = Array.isArray(res?.errors) ? res.errors : Array.isArray(res?.data?.errors) ? res.data.errors : []
  return { ids, itemErrors, error: res?.error || null }
}

/**
 * Sends one chunk (up to 100 emails) as a batch. If Resend rejects the whole batch for
 * validation reasons, falls back to one email at a time so a single bad address cannot
 * block everybody else. Account-level errors (bad key, unverified domain, rate limit)
 * skip the fallback because retrying individually would fail the same way.
 */
async function sendChunk(resend, payload, { dayKey, batchIndex, deadline }) {
  const out = { sent: 0, failed: 0, errors: [] }
  let batchError = null

  try {
    const res = await resend.batch.send(payload, {
      // The idempotency key makes a retried cron call safe: Resend ignores a repeat within 24h.
      idempotencyKey: `daily-${dayKey}-${batchIndex}`,
      batchValidation: 'permissive',
    })
    const { ids, itemErrors, error } = readBatchResult(res)
    if (!error) {
      out.sent += ids.length
      if (itemErrors.length > 0) {
        out.failed += itemErrors.length
        itemErrors.forEach(e => out.errors.push(e.message || 'batch email failed'))
      }
      const unaccounted = payload.length - ids.length - itemErrors.length
      if (unaccounted > 0) {
        out.failed += unaccounted
        out.errors.push('Resend did not confirm ' + unaccounted + ' email(s)')
      }
      return out
    }
    batchError = error
  } catch (err) {
    batchError = { message: err?.message || 'batch threw' }
  }

  const retryable = batchError.statusCode === 422 || batchError.name === 'validation_error'
  if (!retryable) {
    out.failed += payload.length
    out.errors.push(batchError.message || 'batch rejected')
    return out
  }

  // Fallback: one email at a time, within the remaining time budget.
  for (let n = 0; n < payload.length; n++) {
    if (Date.now() > deadline) {
      const left = payload.length - n
      out.failed += left
      out.errors.push('Time budget reached; ' + left + ' email(s) not attempted')
      break
    }
    try {
      const res = await resend.emails.send(payload[n], {
        idempotencyKey: `daily-${dayKey}-${batchIndex}-${n}`,
      })
      if (res?.error) {
        out.failed += 1
        out.errors.push(res.error.message || 'email rejected')
      } else {
        out.sent += 1
      }
    } catch (err) {
      out.failed += 1
      out.errors.push(err?.message || 'email threw')
    }
  }
  return out
}

module.exports = { sendDailyNewsletter, buildPulseHtml, buildEmailHtml, sendChunk, sendableEmail }
