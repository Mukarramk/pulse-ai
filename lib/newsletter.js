const { createClient } = require('@supabase/supabase-js')
const { Resend } = require('resend')
const { SITE_URL, CONTACT_EMAIL } = require('./site')
const { escapeHtml, safeUrl, unsubscribeUrl } = require('./email-utils')

const BATCH_SIZE = 100 // Resend batch API limit
const MAX_TAKE_AGE_MS = 26 * 60 * 60 * 1000 // refuse to send content older than 26h

// Set NEWSLETTER_FROM to an address on a domain verified in Resend.
const FROM = process.env.NEWSLETTER_FROM || 'PulseAI <onboarding@resend.dev>'
const REPLY_TO = process.env.NEWSLETTER_REPLY_TO || CONTACT_EMAIL

const CATEGORY_ORDER = ['Models', 'Tools', 'Money', 'Policy']

function buildPulseHtml(takes, utm) {
  const sorted = [...takes].sort(
    (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
  )
  return sorted
    .map((item, i) => {
      const last = i === sorted.length - 1
      const internalLink = `${SITE_URL}/article/${encodeURIComponent(item.article_id)}?${utm}`
      const imageUrl = safeUrl(item.image_url)

      const imageBlock = imageUrl
        ? `<img src="${escapeHtml(imageUrl)}" alt="" style="width: 100%; height: 200px; object-fit: cover; border-radius: 8px; display: block; margin: 0 0 16px 0;" />`
        : ''

      return `
        <div style="margin-bottom: ${last ? '12px' : '36px'}; padding-bottom: ${last ? '12px' : '36px'}; border-bottom: ${last ? 'none' : '1px solid #E2DFD7'};">
          <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #B91C1C; margin-bottom: 10px;">
            ${escapeHtml(item.category)}
          </div>
          ${imageBlock}
          <h2 style="font-family: Georgia, 'Times New Roman', serif; font-size: 22px; font-weight: 700; line-height: 1.3; margin: 0 0 14px 0; color: #111111;">
            ${escapeHtml(item.article_title)}
          </h2>
          <div style="background: #F3F0E8; border-left: 3px solid #B91C1C; padding: 14px 16px; border-radius: 6px; margin-bottom: 14px;">
            <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 9px; font-weight: 600; text-transform: uppercase; color: #B91C1C; margin-bottom: 6px; letter-spacing: 0.1em;">Why it matters</div>
            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.65; color: #52504A; margin: 0;">${escapeHtml(item.take_email || item.take)}</p>
          </div>
          <a href="${escapeHtml(internalLink)}" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; font-weight: 700; color: #111111; text-decoration: none;">Read on PulseAI →</a>
        </div>`
    })
    .join('')
}

function buildEmailHtml({ dateStr, pulseHtml, utm, unsubscribeLink, isPremium = false }) {
  const proHtml = isPremium ? '' : `
    <div style="background: #F3F0E8; border: 1px solid #C8C3B8; border-radius: 10px; padding: 24px; margin: 32px 0 24px 0; text-align: center;">
      <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 10px; font-weight: 600; color: #B91C1C; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 8px;">PulseAI Pro</div>
      <h3 style="font-family: Georgia, 'Times New Roman', serif; font-size: 19px; font-weight: 700; margin: 0 0 8px 0; color: #111111;">Go deeper with PulseAI Pro</h3>
      <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; line-height: 1.6; color: #52504A; margin: 0 0 16px 0;">Ad-free newsletter, story archive access, and Deep Dives. 1-month free trial.</p>
      <a href="${SITE_URL}/#pricing" style="display: inline-block; background: #B91C1C; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 600;">Start Free Trial →</a>
    </div>`

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F3F0E8; margin: 0; padding: 0;">
  <div style="max-width: 620px; margin: 0 auto; background: #FAF9F6;">
    <div style="padding: 28px 32px 20px 32px; text-align: center; border-bottom: 1px solid #111111;">
      <div style="font-family: Georgia, 'Times New Roman', serif; font-size: 32px; font-weight: 700; letter-spacing: -0.02em; color: #111111; line-height: 1;">Pulse<span style="color: #B91C1C; font-style: italic;">AI</span></div>
      <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 10px; text-transform: uppercase; letter-spacing: 0.2em; color: #52504A; margin-top: 8px;">The Intelligence &amp; Systems Review</div>
      <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 11px; color: #78756E; margin-top: 10px;">${escapeHtml(dateStr)}</div>
    </div>
    <div style="padding: 32px;">
      <h1 style="font-family: Georgia, 'Times New Roman', serif; font-size: 26px; font-weight: 700; line-height: 1.25; margin: 0 0 8px 0; color: #111111;">Your Daily Pulse</h1>
      <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.6; color: #52504A; margin: 0 0 32px 0;">The most important AI &amp; tech stories for busy professionals — in 5 minutes.</p>
      ${pulseHtml}
      ${proHtml}
      <div style="padding-top: 24px; border-top: 1px solid #E2DFD7; text-align: center;">
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; color: #78756E; line-height: 1.6; margin: 0 0 8px 0;">PulseAI provides independently written news summaries and analysis.<br/>Original sources are credited on each PulseAI story page.</p>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; color: #78756E; margin: 0 0 8px 0;">
          <a href="${SITE_URL}?${utm}" style="color: #52504A; text-decoration: underline;">Visit the website</a>
          <span style="margin: 0 6px;">·</span>
          <a href="${SITE_URL}/blog" style="color: #52504A; text-decoration: underline;">Read the blog</a>
        </p>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; color: #78756E; margin: 0 0 8px 0;">
          <a href="mailto:${escapeHtml(CONTACT_EMAIL)}?subject=Sponsoring%20PulseAI" style="color: #52504A; text-decoration: underline;">Sponsor an Issue</a>
          <span style="margin: 0 6px;">·</span>
          <a href="${SITE_URL}/#subscribe" style="color: #52504A; text-decoration: underline;">Manage Preferences</a>
          <span style="margin: 0 6px;">·</span>
          <a href="${escapeHtml(unsubscribeLink)}" style="color: #52504A; text-decoration: underline;">Unsubscribe</a>
        </p>
        <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 10px; color: #78756E; margin: 0 0 8px 0;">
          <a href="${SITE_URL}/terms" style="color: #78756E;">Terms</a>
          · <a href="${SITE_URL}/privacy" style="color: #78756E;">Privacy</a>
          · <a href="${SITE_URL}/refund" style="color: #78756E;">Refunds</a>
        </p>
      </div>
    </div>
  </div>
</body>
</html>`
}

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

  let sent = 0
  let failed = 0
  const errors = []

  for (let i = 0; i < subscribers.length; i += BATCH_SIZE) {
    const chunk = subscribers.slice(i, i + BATCH_SIZE)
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

    try {
      const { error } = await resend.batch.send(payload, { idempotencyKey: `daily-${dayKey}-${i / BATCH_SIZE}` })
      if (error) {
        failed += chunk.length
        errors.push(error.message || 'batch failed')
      } else {
        sent += chunk.length
      }
    } catch (err) {
      failed += chunk.length
      errors.push(err.message || 'batch failed')
    }
  }

  return { status: failed === 0 ? 'ok' : 'partial', sent, failed, errors: errors.slice(0, 3) }
}

module.exports = { sendDailyNewsletter, buildPulseHtml, buildEmailHtml }