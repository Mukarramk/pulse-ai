const crypto = require('crypto')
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
function newsletterEditionDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return values.year + '-' + values.month + '-' + values.day
}

function deliveryIdempotencyKey(editionId, email) {
  const recipientHash = crypto.createHash('sha256').update(String(email).toLowerCase()).digest('hex')
  return 'pulseai-' + editionId + '-' + recipientHash
}

function batchDeliveryIdempotencyKey(editionId, emails) {
  const digest = crypto.createHash('sha256').update(emails.map(email => String(email).toLowerCase()).join('\n')).digest('hex')
  return 'pulseai-batch-' + editionId + '-' + digest
}

function rowsFromRpc(data) {
  if (Array.isArray(data)) return data
  return data ? [data] : []
}

function isFinalDeliveryStatus(status) {
  return ['accepted', 'delivered', 'delayed', 'bounced', 'complained', 'skipped'].includes(status)
}

function isAmbiguousProviderError(error) {
  const statusCode = Number(error && error.statusCode)
  return !Number.isFinite(statusCode) || statusCode >= 500 || (error && error.name === 'idempotency_error')
}

async function sendDailyNewsletter() {
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)
  const resend = new Resend(process.env.RESEND_API_KEY)
  const now = new Date()
  const todayKey = newsletterEditionDate(now)
  const generationCutoff = new Date(now.getTime() - MAX_TAKE_AGE_MS).toISOString()
  const publicationCutoff = new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString()
  const futureLimit = new Date(now.getTime() + 5 * 60 * 1000).toISOString()

  // Resume the oldest unfinished edition before creating a new daily edition.
  const { data: unfinishedEditions, error: unfinishedError } = await supabase.from('newsletter_editions')
    .select('*').in('status', ['sending', 'partial']).lte('edition_date', todayKey)
    .order('edition_date', { ascending: true }).limit(1)
  if (unfinishedError) throw new Error('unfinished newsletter edition lookup failed: ' + unfinishedError.message)
  let existingEdition = (unfinishedEditions && unfinishedEditions[0]) || null
  if (!existingEdition) {
    const { data, error } = await supabase.from('newsletter_editions').select('*').eq('edition_date', todayKey).maybeSingle()
    if (error) throw new Error('newsletter edition lookup failed: ' + error.message)
    existingEdition = data || null
  }
  const dayKey = existingEdition ? String(existingEdition.edition_date).slice(0, 10) : todayKey
  if (existingEdition && existingEdition.status === 'completed') return { status: 'skipped', reason: 'today newsletter edition is already completed' }
  let selectedStories = existingEdition && Array.isArray(existingEdition.selected_stories) ? existingEdition.selected_stories : null

  if (!selectedStories) {
    const { data: candidates, error: candidatesError } = await supabase.from('pulse_articles')
      .select('article_id, article_title, source, source_url, category, take_email, image_url, image_urls, published_at, generated_at')
      .gte('generated_at', generationCutoff)
      .gte('published_at', publicationCutoff)
      .lte('published_at', futureLimit)
      .order('published_at', { ascending: false })
      .limit(40)
    if (candidatesError) throw new Error('pulse_articles query failed: ' + candidatesError.message)
    if (!candidates || candidates.length === 0) return { status: 'skipped', reason: 'no fresh stories generated for this edition' }

    const candidateIds = candidates.map(item => item.article_id).filter(Boolean)
    const { data: history, error: historyError } = await supabase.from('newsletter_story_history')
      .select('article_id').in('article_id', candidateIds)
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
    selectedStories = Array.from(selectedByCategory.values())
    if (!selectedStories.length) return { status: 'skipped', reason: 'no new stories; all eligible stories were already sent or failed newsletter quality checks' }
  }

  const leaseToken = crypto.randomUUID()
  const { data: reserved, error: reserveError } = await supabase.rpc('reserve_newsletter_edition', {
    p_edition_date: dayKey,
    p_story_ids: selectedStories.map(item => item.article_id),
    p_selected_stories: selectedStories,
    p_lease_token: leaseToken,
    p_lease_seconds: 90
  })
  if (reserveError) throw new Error('newsletter edition reservation failed: ' + reserveError.message)
  const edition = rowsFromRpc(reserved)[0]
  if (!edition) return { status: 'skipped', reason: 'another newsletter run holds the edition lease or the edition is already complete' }

  const takes = Array.isArray(edition.selected_stories) ? edition.selected_stories : selectedStories
  if (!takes.length) {
    await supabase.rpc('finish_newsletter_edition', { p_edition_id: edition.id, p_lease_token: leaseToken, p_status: 'completed' })
    return { status: 'skipped', reason: 'edition has no stories' }
  }

  // Seed the confirmed-recipient snapshot if an earlier run crashed before seeding.
  const { data: existingDeliveryRows, error: existingDeliveryError } = await supabase.from('newsletter_deliveries')
    .select('recipient_email').eq('edition_id', edition.id).limit(1)
  if (existingDeliveryError) throw new Error('newsletter recipient snapshot lookup failed: ' + existingDeliveryError.message)
  if (!existingDeliveryRows || existingDeliveryRows.length === 0) {
    const { data: subscribers, error: subError } = await supabase.from('subscribers')
      .select('email').not('confirmed_at', 'is', null)
    if (subError) throw new Error('subscribers query failed: ' + subError.message)
    const deliveryRows = []
    let skippedInvalid = 0
    for (const sub of subscribers || []) {
      const email = sendableEmail(sub.email)
      if (email) deliveryRows.push({ edition_id: edition.id, recipient_email: email, status: 'pending', attempts: 0 })
      else skippedInvalid += 1
    }
    if (deliveryRows.length) {
      const { error: seedError } = await supabase.from('newsletter_deliveries')
        .upsert(deliveryRows, { onConflict: 'edition_id,recipient_email', ignoreDuplicates: true })
      if (seedError) throw new Error('newsletter recipient snapshot failed: ' + seedError.message)
    }
    if (!deliveryRows.length) {
      await supabase.rpc('finish_newsletter_edition', { p_edition_id: edition.id, p_lease_token: leaseToken, p_status: 'completed' })
      return { status: 'skipped', reason: 'no valid confirmed subscribers', skippedInvalid }
    }
  }

  const editionDate = new Date(dayKey + 'T12:00:00+05:30')
  const dateStr = editionDate.toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Kolkata',
  })
  const utm = 'utm_source=newsletter&utm_medium=email&utm_campaign=daily'
  const pulseHtml = buildPulseHtml(takes, utm)
  const deadline = Date.now() + SEND_BUDGET_MS
  let acceptedThisRun = 0
  let failedThisRun = 0
  let unknownThisRun = 0
  let skippedThisRun = 0
  const errors = []

  // Claim up to Resend's 100-message batch limit atomically.
  while (Date.now() < deadline) {
    const { data: claimed, error: claimError } = await supabase.rpc('claim_newsletter_deliveries', {
      p_edition_id: edition.id, p_limit: 100, p_lease_seconds: 90
    })
    if (claimError) throw new Error('newsletter recipient claim failed: ' + claimError.message)
    const batch = Array.isArray(claimed) ? claimed : []
    if (!batch.length) break

    const emails = batch.map(row => row.recipient_email)
    const { data: activeSubscribers, error: activeError } = await supabase.from('subscribers')
      .select('email,is_premium').in('email', emails).not('confirmed_at', 'is', null)
    if (activeError) throw new Error('subscriber status recheck failed: ' + activeError.message)
    const activeMap = new Map((activeSubscribers || []).map(row => [String(row.email).toLowerCase(), row]))
    const activeRows = []
    const inactiveEmails = []
    for (const delivery of batch) {
      const email = String(delivery.recipient_email).toLowerCase()
      if (activeMap.has(email)) activeRows.push({ delivery, email, subscriber: activeMap.get(email) })
      else inactiveEmails.push(email)
    }

    if (inactiveEmails.length) {
      const { error } = await supabase.from('newsletter_deliveries').update({
        status: 'skipped', lease_expires_at: null, last_error: 'Subscriber is no longer confirmed',
        updated_at: new Date().toISOString()
      }).eq('edition_id', edition.id).in('recipient_email', inactiveEmails)
      if (error) errors.push('Could not record unsubscribed recipients')
      skippedThisRun += inactiveEmails.length
    }
    if (!activeRows.length) continue

    const payload = activeRows.map(({ email, subscriber, delivery }) => {
      const link = unsubscribeUrl(email)
      return {
        from: FROM, to: [email], replyTo: REPLY_TO,
        subject: 'PulseAI Daily — ' + dateStr,
        html: buildEmailHtml({ dateStr, pulseHtml, utm, unsubscribeLink: link, isPremium: subscriber.is_premium === true }),
        headers: {
          'List-Unsubscribe': '<' + link + '>',
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
        },
        tags: [
          { name: 'pulseai_edition', value: edition.id },
          { name: 'pulseai_delivery', value: delivery.delivery_token }
        ]
      }
    })

    let batchResult
    try {
      batchResult = await resend.batch.send(payload, {
        idempotencyKey: batchDeliveryIdempotencyKey(edition.id, activeRows.map(row => row.email))
      })
    } catch (error) {
      const message = String(error && error.message || 'Batch request outcome is ambiguous').slice(0, 500)
      const writes = await Promise.all(activeRows.map(({ email }) => supabase.from('newsletter_deliveries').update({
        status: 'unknown', lease_expires_at: null, last_error: message, updated_at: new Date().toISOString()
      }).eq('edition_id', edition.id).eq('recipient_email', email).not('status', 'in', '(accepted,delivered,delayed,bounced,complained,skipped)')))
      if (writes.some(result => result.error)) errors.push('Could not persist ambiguous batch outcome')
      unknownThisRun += activeRows.length
      continue
    }

    const batchError = batchResult && batchResult.error
    if (batchError && (batchError.statusCode === 422 || batchError.name === 'validation_error')) {
      // Strict batch validation is atomic: no email in this chunk was sent. Fall back
      // individually so one provider-side validation issue cannot block valid recipients.
      for (let index = 0; index < activeRows.length; index++) {
        const { email } = activeRows[index]
        if (Date.now() >= deadline) {
          const untouched = activeRows.slice(index).map(row => row.email)
          if (untouched.length) await supabase.from('newsletter_deliveries').update({
            status: 'pending', lease_expires_at: null, updated_at: new Date().toISOString()
          }).eq('edition_id', edition.id).in('recipient_email', untouched).eq('status', 'sending')
          break
        }
        try {
          const result = await resend.emails.send(payload[index], {
            idempotencyKey: deliveryIdempotencyKey(edition.id, email)
          })
          if (result && result.error) {
            const ambiguous = isAmbiguousProviderError(result.error)
            const { error } = await supabase.from('newsletter_deliveries').update({
              status: ambiguous ? 'unknown' : 'failed', lease_expires_at: null,
              last_error: String(result.error.message || 'Resend rejected the email').slice(0, 500),
              updated_at: new Date().toISOString()
            }).eq('edition_id', edition.id).eq('recipient_email', email)
              .not('status', 'in', '(accepted,delivered,delayed,bounced,complained,skipped)')
            if (error) errors.push('Could not record a rejected email')
            if (ambiguous) unknownThisRun += 1
            else failedThisRun += 1
          } else if (result && result.data && result.data.id) {
            const { error } = await supabase.from('newsletter_deliveries').update({
              status: 'accepted', provider_message_id: result.data.id, accepted_at: new Date().toISOString(),
              lease_expires_at: null, last_error: null, updated_at: new Date().toISOString()
            }).eq('edition_id', edition.id).eq('recipient_email', email).not('status', 'in', '(delivered,delayed,bounced,complained,skipped)')
            if (error) { unknownThisRun += 1; errors.push('Provider accepted an email but its record needs reconciliation') }
            else acceptedThisRun += 1
          } else {
            await supabase.from('newsletter_deliveries').update({
              status: 'unknown', lease_expires_at: null,
              last_error: 'Resend returned no message ID; provider outcome is ambiguous',
              updated_at: new Date().toISOString()
            }).eq('edition_id', edition.id).eq('recipient_email', email).not('status', 'in', '(accepted,delivered,delayed,bounced,complained,skipped)')
            unknownThisRun += 1
          }
        } catch (error) {
          await supabase.from('newsletter_deliveries').update({
            status: 'unknown', lease_expires_at: null,
            last_error: String(error && error.message || 'Network error; provider outcome is ambiguous').slice(0, 500),
            updated_at: new Date().toISOString()
          }).eq('edition_id', edition.id).eq('recipient_email', email).not('status', 'in', '(accepted,delivered,delayed,bounced,complained,skipped)')
          unknownThisRun += 1
        }
      }
      continue
    }

    if (batchError) {
      const message = String(batchError.message || 'Resend batch rejected').slice(0, 500)
      const ambiguous = isAmbiguousProviderError(batchError)
      const nextStatus = ambiguous ? 'unknown' : 'failed'
      const writes = await Promise.all(activeRows.map(({ email }) => supabase.from('newsletter_deliveries').update({
        status: nextStatus, lease_expires_at: null, last_error: message, updated_at: new Date().toISOString()
      }).eq('edition_id', edition.id).eq('recipient_email', email)
        .not('status', 'in', '(accepted,delivered,delayed,bounced,complained,skipped)')))
      if (writes.some(result => result.error)) errors.push('Could not persist batch rejection')
      if (ambiguous) unknownThisRun += activeRows.length
      else failedThisRun += activeRows.length
      continue
    }

    const ids = Array.isArray(batchResult && batchResult.data)
      ? batchResult.data.map(item => item && item.id).filter(Boolean)
      : Array.isArray(batchResult && batchResult.data && batchResult.data.data)
        ? batchResult.data.data.map(item => item && item.id).filter(Boolean)
        : []
    if (ids.length !== activeRows.length) {
      const writes = await Promise.all(activeRows.map(({ email }) => supabase.from('newsletter_deliveries').update({
        status: 'unknown', lease_expires_at: null, last_error: 'Resend batch returned an unexpected number of message IDs',
        updated_at: new Date().toISOString()
      }).eq('edition_id', edition.id).eq('recipient_email', email).not('status', 'in', '(accepted,delivered,delayed,bounced,complained,skipped)')))
      if (writes.some(result => result.error)) errors.push('Could not persist ambiguous batch response')
      unknownThisRun += activeRows.length
      continue
    }

    const acceptedAt = new Date().toISOString()
    const acceptedWrites = await Promise.all(activeRows.map(({ email }, index) =>
      supabase.from('newsletter_deliveries').update({
        status: 'accepted', provider_message_id: ids[index], accepted_at: acceptedAt,
        lease_expires_at: null, last_error: null, updated_at: acceptedAt
      }).eq('edition_id', edition.id).eq('recipient_email', email)
        .not('status', 'in', '(delivered,delayed,bounced,complained,skipped)')
    ))
    const acceptedErrors = acceptedWrites.filter(result => result.error)
    if (acceptedErrors.length) {
      unknownThisRun += acceptedErrors.length
      acceptedThisRun += activeRows.length - acceptedErrors.length
      errors.push('Resend accepted a batch but some recipient records need reconciliation')
    } else {
      acceptedThisRun += activeRows.length
    }
  }

  const { data: deliveryRows, error: deliveryReadError } = await supabase.from('newsletter_deliveries')
    .select('status,attempts').eq('edition_id', edition.id)
  if (deliveryReadError) throw new Error('newsletter delivery summary failed: ' + deliveryReadError.message)
  const counts = (deliveryRows || []).reduce((acc, row) => {
    acc[row.status] = (acc[row.status] || 0) + 1
    return acc
  }, {})
  const retryableFailures = (deliveryRows || []).filter(row => row.status === 'failed' && Number(row.attempts || 0) < 3).length
  const exhaustedFailures = (deliveryRows || []).filter(row => row.status === 'failed' && Number(row.attempts || 0) >= 3).length
  const pendingCount = (counts.pending || 0) + (counts.sending || 0) + retryableFailures + (counts.unknown || 0)
  const finalStatus = pendingCount > 0 ? 'partial' : exhaustedFailures > 0 ? 'failed' : 'completed'
  const { error: finishError } = await supabase.rpc('finish_newsletter_edition', {
    p_edition_id: edition.id, p_lease_token: leaseToken, p_status: finalStatus
  })
  if (finishError) errors.push('Could not release the newsletter edition lease')

  const acceptedTotal = (counts.accepted || 0) + (counts.delivered || 0) + (counts.delayed || 0) + (counts.bounced || 0) + (counts.complained || 0)
  const deliveredTotal = counts.delivered || 0
  if (acceptedTotal > 0) {
    const historyRows = takes.map(item => ({
      article_id: item.article_id, article_title: item.article_title,
      source: item.source || null, source_url: item.source_url || null,
      newsletter_date: dayKey, sent_at: new Date().toISOString(),
      delivery_status: finalStatus === 'completed' ? 'sent' : 'partial',
      delivered_count: deliveredTotal, accepted_count: acceptedTotal, edition_id: edition.id
    }))
    const { error: ledgerError } = await supabase.from('newsletter_story_history')
      .upsert(historyRows, { onConflict: 'article_id' })
    if (ledgerError) {
      errors.push('Newsletter story history could not be reconciled: ' + ledgerError.message)
    } else {
      const { error: syncError } = await supabase.rpc('sync_newsletter_story_delivery_counts', { p_edition_id: edition.id })
      if (syncError) errors.push('Newsletter delivery totals could not be reconciled: ' + syncError.message)
    }
  }

  const status = finalStatus === 'completed' && errors.length === 0 ? 'ok' : finalStatus === 'failed' ? 'failed' : 'partial'
  return {
    status, edition_date: dayKey, stories_included: takes.length,
    accepted_this_run: acceptedThisRun, failed_this_run: failedThisRun,
    unknown_this_run: unknownThisRun, skipped_unsubscribed: skippedThisRun,
    accepted_total: acceptedTotal, delivered_total: deliveredTotal,
    pending_or_unresolved: pendingCount, errors: [...new Set(errors)].slice(0, 3)
  }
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

module.exports = { sendDailyNewsletter, buildPulseHtml, buildEmailHtml, sendChunk, sendableEmail, storyTitleSimilarity, newsletterPublisherKey, newsletterEditionDate, deliveryIdempotencyKey, batchDeliveryIdempotencyKey, isFinalDeliveryStatus, isAmbiguousProviderError }
