const { createClient } = require('@supabase/supabase-js')
const { Resend } = require('resend')
const { SITE_URL, CONTACT_EMAIL, PARTNERSHIPS_EMAIL } = require('./site')
const { escapeHtml, safeUrl, unsubscribeUrl, normalizeEmail } = require('./email-utils')
const { activeSponsor, trackedUrl } = require('./sponsors')

const BATCH_SIZE = 100 // Resend batch API limit
const MAX_TAKE_AGE_MS = 26 * 60 * 60 * 1000 // refuse to send content older than 26h
const SEND_BUDGET_MS = 40 * 1000 // stop one-by-one fallback sends well inside the 60s function limit

// Set NEWSLETTER_FROM to an address on a domain verified in Resend, e.g.
// "PulseAI <daily@yourdomain.com>". The default only delivers to your own Resend account email.
const FROM = process.env.NEWSLETTER_FROM || 'PulseAI <onboarding@resend.dev>'
const REPLY_TO = process.env.NEWSLETTER_REPLY_TO || CONTACT_EMAIL

// PulseAI brand palette, matching the website (cream paper, black ink, red accent).
// Email clients ignore CSS variables and web fonts, so everything is inlined with safe fallbacks.
const BRAND = {
  outer: '#EDEAE2', paper: '#FAF9F6', card: '#F3F0E8', line: '#E2DFD7',
  ink: '#111111', body: '#52504A', meta: '#78756E', red: '#B91C1C', onInk: '#D6D3CB',
}
const SERIF = "Georgia, 'Times New Roman', Times, serif"
const MONO = "'Courier New', Courier, monospace"
const CATEGORY_ORDER = ['Models', 'Tools', 'Money', 'Policy']

function newsletterPublisherKey(item) {
  try { return new URL(item.source_url).hostname.toLowerCase().replace(/^www\./, '') } catch (_) { return String(item.source || '').toLowerCase() }
}

function storyTitleSimilarity(left, right) {
  const stop = new Set(['a', 'an', 'and', 'are', 'as', 'at', 'by', 'for', 'from', 'in', 'into', 'is', 'its', 'of', 'on', 'or', 'the', 'to', 'with', 'will', 'how', 'why', 'what', 'after', 'over', 'new'])
  const tokens = value => new Set(String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(word => word && !stop.has(word)))
  const a = tokens(left)
  const b = tokens(right)
  if (!a.size || !b.size) return 0
  let overlap = 0
  for (const word of a) if (b.has(word)) overlap += 1
  return overlap / (a.size + b.size - overlap)
}

// Small monospace caps label. `text` must already be escaped.
function label(text, color = BRAND.red) {
  return `<span style="font-family: ${MONO}; font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: ${color};">${text}</span>`
}

function buildPulseHtml(takes, utm) {
  const sorted = [...takes].sort(
    (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
  )
  return sorted
    .map((item, i) => {
      const internalLink = escapeHtml(`${SITE_URL}/article/${encodeURIComponent(item.article_id)}?${utm}`)
      const imageUrls = [item.image_url].concat(Array.isArray(item.image_urls) ? item.image_urls : [])
        .map(safeUrl).filter((url, index, all) => url && all.indexOf(url) === index).slice(0, 3)
      const number = String(i + 1).padStart(2, '0')

      const imageBlock = imageUrls.length
        ? '<a href="' + internalLink + '" style="display: block; margin: 0 0 12px 0;"><img src="' + escapeHtml(imageUrls[0]) + '" alt="' + escapeHtml(item.article_title) + '" width="548" style="width: 100%; max-width: 100%; height: 230px; object-fit: cover; display: block; border: 0; border-radius: 2px;" /></a>' +
          (imageUrls[1] ? '<a href="' + internalLink + '" style="display: block; margin: 0 0 20px 0;"><img src="' + escapeHtml(imageUrls[1]) + '" alt="' + escapeHtml(item.article_title) + ' — additional image" width="548" style="width: 100%; max-width: 100%; height: 150px; object-fit: cover; display: block; border: 0; border-radius: 2px;" /></a>' : '')
        : ''

      return `
        <div style="padding: 34px 0; border-top: 1px solid ${BRAND.line};">
          <div style="margin: 0 0 14px 0;">${label(number)}<span style="font-family: ${MONO}; font-size: 11px; color: ${BRAND.meta};">&nbsp;&nbsp;/&nbsp;&nbsp;</span>${label(escapeHtml(item.category), BRAND.ink)}</div>
          ${imageBlock}
          <h2 style="font-family: ${SERIF}; font-size: 25px; font-weight: 700; line-height: 1.25; letter-spacing: -0.01em; margin: 0 0 18px 0; color: ${BRAND.ink};">
            <a href="${internalLink}" style="color: ${BRAND.ink}; text-decoration: none;">${escapeHtml(item.article_title)}</a>
          </h2>
          <div style="background: ${BRAND.card}; border-left: 3px solid ${BRAND.red}; padding: 16px 20px 18px 20px; margin: 0 0 20px 0;">
            ${label('Why it matters')}
            <p style="font-family: ${SERIF}; font-size: 16px; line-height: 1.65; color: ${BRAND.body}; margin: 8px 0 0 0;">${escapeHtml(item.take_email || item.take)}</p>
          </div>
          <a href="${internalLink}" style="font-family: ${MONO}; font-size: 12px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: ${BRAND.red}; text-decoration: none; border-bottom: 1px solid ${BRAND.red}; padding-bottom: 2px;">Read the full story &rarr;</a>
        </div>`
    })
    .join('')
}

function buildEmailHtml({ dateStr, pulseHtml, utm, unsubscribeLink, isPremium = false }) {
  const mailto = `mailto:${PARTNERSHIPS_EMAIL}?subject=Sponsoring%20PulseAI`
  const booked = isPremium ? null : activeSponsor('newsletter')
  const bookedHtml = booked ? `<div style="background: ${BRAND.card}; border: 1px solid ${BRAND.line}; padding: 20px 22px; margin: 0 0 32px 0;">
        ${label('Sponsored', BRAND.meta)}
        <div style="font-family: ${SERIF}; font-size: 18px; font-weight: 700; color: ${BRAND.ink}; margin: 8px 0 4px 0;">${escapeHtml(booked.name)}</div>
        <p style="font-family: ${SERIF}; font-size: 15px; line-height: 1.6; color: ${BRAND.body}; margin: 0 0 12px 0;">${escapeHtml(booked.tagline)}</p>
        <a href="${escapeHtml(trackedUrl(booked, 'newsletter'))}" rel="sponsored" style="font-family: ${MONO}; font-size: 12px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: ${BRAND.red}; text-decoration: none; border-bottom: 1px solid ${BRAND.red}; padding-bottom: 2px;">${escapeHtml(booked.cta)} &rarr;</a>
      </div>` : ''
  const sponsorHtml = (isPremium || booked) ? '' : `<div style="background: ${BRAND.card}; border: 1px solid ${BRAND.line}; padding: 26px 24px; margin: 0 0 28px 0; text-align: center;">
        ${label('Advertise', BRAND.meta)}
        <h3 style="font-family: ${SERIF}; font-size: 20px; font-weight: 700; margin: 8px 0 8px 0; color: ${BRAND.ink};">Want to sponsor PulseAI?</h3>
        <p style="font-family: ${SERIF}; font-size: 15px; line-height: 1.6; color: ${BRAND.body}; margin: 0 0 18px 0;">Reach busy engineers, product leaders and founders. Just reply to this email.</p>
        <a href="${mailto}" style="display: inline-block; background: ${BRAND.ink}; color: ${BRAND.paper}; padding: 12px 24px; border-radius: 2px; text-decoration: none; font-family: ${MONO}; font-weight: 700; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase;">Get in touch &rarr;</a>
      </div>`
  const proHtml = isPremium ? '' : `<div style="background: ${BRAND.ink}; padding: 34px 28px; margin: 0 0 28px 0; text-align: center;">
        ${label('PulseAI Pro', BRAND.onInk)}
        <h3 style="font-family: ${SERIF}; font-size: 24px; font-weight: 700; line-height: 1.25; margin: 10px 0 10px 0; color: ${BRAND.paper};">Go deeper with <span style="font-style: italic; color: #E26B6B;">Pro</span></h3>
        <p style="font-family: ${SERIF}; font-size: 15px; line-height: 1.6; color: ${BRAND.onInk}; margin: 0 0 20px 0;">Ad-free newsletter and in-depth Deep Dives.<br/>Your first month is free.</p>
        <a href="${SITE_URL}/#pricing" style="display: inline-block; background: ${BRAND.red}; color: #ffffff; padding: 13px 28px; border-radius: 2px; text-decoration: none; font-family: ${MONO}; font-weight: 700; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase;">Start free trial &rarr;</a>
      </div>`
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>PulseAI Daily</title>
</head>
<body style="margin: 0; padding: 0; background: ${BRAND.outer};" bgcolor="${BRAND.outer}">
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; color: transparent; mso-hide: all;">The AI and tech stories that matter today, each with a clear "why it matters".</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${BRAND.outer}" style="background: ${BRAND.outer};">
    <tr><td align="center" style="padding: 24px 12px;">
      <table role="presentation" width="620" cellpadding="0" cellspacing="0" border="0" bgcolor="${BRAND.paper}" style="width: 100%; max-width: 620px; background: ${BRAND.paper}; border: 1px solid ${BRAND.line};">
        <tr><td style="padding: 0 36px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-bottom: 1px solid ${BRAND.ink};">
            <tr>
              <td style="padding: 18px 0 12px 0; font-family: ${MONO}; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: ${BRAND.meta};">Daily edition</td>
              <td align="right" style="padding: 18px 0 12px 0; font-family: ${MONO}; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: ${BRAND.meta};">${escapeHtml(String(dateStr).toUpperCase())}</td>
            </tr>
          </table>
          <div style="text-align: center; padding: 30px 0 26px 0; border-bottom: 3px double ${BRAND.ink};">
            <div style="font-family: ${SERIF}; font-size: 46px; font-weight: 700; line-height: 1; letter-spacing: -0.02em; color: ${BRAND.ink};">Pulse<span style="font-style: italic; color: ${BRAND.red};">AI</span></div>
            <div style="font-family: ${MONO}; font-size: 10px; letter-spacing: 0.28em; text-transform: uppercase; color: ${BRAND.meta}; margin-top: 12px;">The Intelligence &amp; Systems Review</div>
          </div>
          <p style="font-family: ${SERIF}; font-size: 18px; font-style: italic; line-height: 1.6; color: ${BRAND.body}; text-align: center; margin: 28px 12px 30px 12px;">The AI and tech stories that matter today, each with a clear &ldquo;why it matters&rdquo;. Five minutes, no noise.</p>
          ${bookedHtml}
          ${pulseHtml}
          <div style="border-top: 1px solid ${BRAND.line}; margin: 0 0 32px 0;"></div>
          ${sponsorHtml}
          ${proHtml}
        </td></tr>
        <tr><td bgcolor="${BRAND.card}" style="background: ${BRAND.card}; border-top: 1px solid ${BRAND.line}; padding: 28px 36px; text-align: center;">
          <p style="font-family: ${SERIF}; font-size: 13px; line-height: 1.6; color: ${BRAND.meta}; margin: 0 0 14px 0;">PulseAI provides independently written news summaries and analysis.<br/>Original sources are credited on each PulseAI story page.</p>
          <p style="font-family: ${MONO}; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; margin: 0 0 10px 0;">
            <a href="${SITE_URL}?${utm}" style="color: ${BRAND.ink}; text-decoration: none;">Website</a>
            <span style="color: ${BRAND.meta};">&nbsp;&middot;&nbsp;</span>
            <a href="${SITE_URL}/blog" style="color: ${BRAND.ink}; text-decoration: none;">Blog</a>
            <span style="color: ${BRAND.meta};">&nbsp;&middot;&nbsp;</span>
            <a href="${SITE_URL}/terms" style="color: ${BRAND.ink}; text-decoration: none;">Terms</a>
            <span style="color: ${BRAND.meta};">&nbsp;&middot;&nbsp;</span>
            <a href="${SITE_URL}/privacy" style="color: ${BRAND.ink}; text-decoration: none;">Privacy</a>
            <span style="color: ${BRAND.meta};">&nbsp;&middot;&nbsp;</span>
            <a href="${SITE_URL}/refund" style="color: ${BRAND.ink}; text-decoration: none;">Refunds</a>
          </p>
          <p style="font-family: ${MONO}; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; margin: 0;"><a href="${escapeHtml(unsubscribeLink)}" style="color: ${BRAND.meta}; text-decoration: underline;">Unsubscribe</a></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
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

  const now = new Date()
  const generationCutoff = new Date(now.getTime() - MAX_TAKE_AGE_MS).toISOString()
  const publicationCutoff = new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString()
  const futureLimit = new Date(now.getTime() + 5 * 60 * 1000).toISOString()

  const { data: candidates, error: candidatesError } = await supabase.from('pulse_articles')
    .select('article_id, article_title, source, source_url, category, take_email, image_url, image_urls, published_at, generated_at')
    .gte('generated_at', generationCutoff)
    .gte('published_at', publicationCutoff)
    .lte('published_at', futureLimit)
    .order('published_at', { ascending: false })
    .limit(40)
  if (candidatesError) throw new Error('pulse_articles query failed: ' + candidatesError.message)
  if (!candidates || candidates.length === 0) {
    return { status: 'skipped', reason: 'no fresh stories generated for this edition' }
  }

  const candidateIds = candidates.map(item => item.article_id).filter(Boolean)
  const { data: history, error: historyError } = await supabase.from('newsletter_story_history')
    .select('article_id')
    .in('article_id', candidateIds)
  if (historyError) throw new Error('newsletter story history lookup failed: ' + historyError.message)
  const alreadySent = new Set((history || []).map(item => item.article_id))

  const selectedByCategory = new Map()
  const sourceCounts = new Map()
  for (const item of candidates) {
    if (!item.article_id || alreadySent.has(item.article_id) || !item.take_email) continue
    if (selectedByCategory.has(item.category)) continue
    if (Array.from(selectedByCategory.values()).some(existing => storyTitleSimilarity(existing.article_title, item.article_title) >= 0.72)) continue
    const sourceKey = newsletterPublisherKey(item)
    if (sourceKey && (sourceCounts.get(sourceKey) || 0) >= 2) continue
    selectedByCategory.set(item.category, item)
    if (sourceKey) sourceCounts.set(sourceKey, (sourceCounts.get(sourceKey) || 0) + 1)
  }
  const takes = Array.from(selectedByCategory.values())
  if (takes.length === 0) {
    return { status: 'skipped', reason: 'no new stories; all eligible stories were already sent or failed newsletter quality checks' }
  }

  const { data: subscribers, error: subError } = await supabase.from('subscribers').select('email, is_premium').not('confirmed_at', 'is', null)
  if (subError) throw new Error(`subscribers query failed: ${subError.message}`)
  if (!subscribers || subscribers.length === 0) return { status: 'skipped', reason: 'no subscribers' }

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

  // Record story IDs only after at least one recipient was accepted by Resend.
  // The unique article_id key prevents a story from appearing in a later edition.
  if (sent > 0) {
    const historyRows = takes.map(item => ({
      article_id: item.article_id,
      article_title: item.article_title,
      source: item.source || null,
      source_url: item.source_url || null,
      newsletter_date: dayKey,
      sent_at: new Date().toISOString(),
      delivery_status: failed === 0 ? 'sent' : 'partial',
      delivered_count: sent
    }))
    const { error: ledgerError } = await supabase.from('newsletter_story_history')
      .upsert(historyRows, { onConflict: 'article_id', ignoreDuplicates: true })
    if (ledgerError) {
      return {
        status: 'partial',
        sent,
        failed,
        skippedInvalid,
        ledger_error: 'Newsletter was sent but story history could not be saved: ' + ledgerError.message,
        errors: [...new Set(errors)].slice(0, 3)
      }
    }
  }

  // Never report 'ok' unless something was actually sent and nothing failed.
  const status = failed === 0 && sent > 0 ? 'ok' : 'partial'
  return { status, sent, failed, skippedInvalid, stories_included: takes.length, errors: [...new Set(errors)].slice(0, 3) }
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

module.exports = { sendDailyNewsletter, buildPulseHtml, buildEmailHtml, sendChunk, sendableEmail, storyTitleSimilarity, newsletterPublisherKey }
