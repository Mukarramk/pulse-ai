const fs = require('fs')
const crypto = require('crypto')
const path = require('path')
const matter = require('gray-matter')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { Resend } = require('resend')
const { getServerSupabase } = require('./supabase')
const { SITE_URL } = require('./site')
const { escapeHtml, normalizeEmail, unsubscribeUrl } = require('./email-utils')
const { sendableEmail } = require('./newsletter')
const { validateNewsletterSender } = require('./publication-quality')
const { canClaimDelivery, shouldSkipUnconfirmedSubscriber, classifyProviderOutcome } = require('./editorial-delivery-state')

const PAGE_SIZE = 500

// Supabase applies a maximum row cap to each response. Read every page explicitly
// so a larger confirmed list or delivery ledger is never silently truncated.
async function fetchAllPages(makeQuery, label) {
  const rows = []
  let cursor = null
  for (;;) {
    const query = makeQuery(cursor)
    const { data, error } = await query.order('email', { ascending: true }).limit(PAGE_SIZE)
    if (error) throw new Error(label + ': ' + error.message)
    const page = Array.isArray(data) ? data : []
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
    const nextCursor = page[page.length - 1]?.email
    if (typeof nextCursor !== 'string' || nextCursor <= cursor) {
      throw new Error(label + ': keyset pagination cursor is missing or did not advance')
    }
    cursor = nextCursor
  }
}

function isCanonicalEditorialUrl(responseUrl, articleUrl, siteUrl = SITE_URL) {
  try {
    const expected = new URL(articleUrl)
    const actual = new URL(responseUrl)
    const site = new URL(siteUrl)
    return expected.origin === site.origin &&
      actual.origin === expected.origin &&
      actual.pathname === expected.pathname &&
      actual.search === '' &&
      actual.hash === '' &&
      !actual.username &&
      !actual.password
  } catch {
    return false
  }
}

function loadPublishedEditorial(slug) {
  if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9-_]*$/i.test(slug)) {
    throw new Error('Invalid editorial slug')
  }
  const filePath = path.join(process.cwd(), 'posts', 'editorials', slug + '.md')
  if (!fs.existsSync(filePath)) throw new Error('Editorial file not found')
  const parsed = matter(fs.readFileSync(filePath, 'utf8'))
  if (parsed.data.status !== 'published') throw new Error('Editorial is not marked published')
  if (!parsed.data.title || !parsed.data.date || !parsed.content.trim()) {
    throw new Error('Editorial is missing required publication fields')
  }
  return { slug, frontmatter: parsed.data, markdown: parsed.content }
}

async function renderEditorialMarkdown(markdown) {
  const [{ default: ReactMarkdown }, { default: remarkGfm }] = await Promise.all([
    import('react-markdown'),
    import('remark-gfm'),
  ])
  return renderToStaticMarkup(React.createElement(ReactMarkdown, { remarkPlugins: [remarkGfm] }, markdown))
}

async function buildEditorialEmail({ editorial, email, renderedHtml }) {
  const title = String(editorial.frontmatter.title)
  const articleUrl = SITE_URL + '/editorial/' + encodeURIComponent(editorial.slug)
  const unsub = unsubscribeUrl(email)
  const editorialHtml = renderedHtml ?? await renderEditorialMarkdown(editorial.markdown)
  const plainText = [
    'Pulse AI Editorial',
    '',
    title,
    editorial.frontmatter.subtitle || '',
    'By ' + (editorial.frontmatter.author || 'PulseAI Editorial Desk'),
    '',
    editorial.markdown,
    '',
    'Read online: ' + articleUrl,
    '',
    'Unsubscribe: ' + unsub,
  ].join('\n')
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#edeae2;color:#111;font-family:Georgia,'Times New Roman',serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#edeae2;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="640" cellspacing="0" cellpadding="0" style="width:100%;max-width:640px;background:#faf9f6;border:1px solid #e2dfd7"><tr><td style="padding:34px 36px">
<p style="font:11px 'Courier New',monospace;letter-spacing:.16em;text-transform:uppercase;color:#b91c1c;margin:0 0 24px">Pulse AI Editorial</p>
<h1 style="font-size:32px;line-height:1.2;margin:0 0 10px">${escapeHtml(title)}</h1>
<p style="font-size:16px;color:#78756e;margin:0 0 8px">${escapeHtml(editorial.frontmatter.subtitle || '')}</p>
<p style="font:12px 'Courier New',monospace;color:#78756e;margin:0 0 28px">BY ${escapeHtml(editorial.frontmatter.author || 'PulseAI Editorial Desk')}</p>
<div style="border-top:1px solid #e2dfd7;padding-top:24px;white-space:pre-wrap;font-size:16px;line-height:1.75;color:#333">${editorialHtml}</div>
<p style="margin:30px 0 0"><a href="${escapeHtml(articleUrl)}" style="color:#b91c1c">Read this editorial on PulseAI</a></p>
</td></tr><tr><td style="padding:20px 36px;background:#f3f0e8;border-top:1px solid #e2dfd7;text-align:center;font:11px 'Courier New',monospace;color:#78756e">
PulseAI Brief · <a href="${escapeHtml(unsub)}" style="color:#78756e">Unsubscribe</a>
</td></tr></table></td></tr></table></body></html>`
  return { subject: 'Pulse AI Editorial', html, text: plainText, unsubscribe: unsub }
}

function buildSubscriberIndex(subscribers) {
  // Preserve exact stored addresses for case-sensitive PostgREST consent lookups.
  // Ambiguous case-variant duplicates fail closed rather than choosing one row.
  const index = new Map()
  for (const subscriber of subscribers || []) {
    const normalized = sendableEmail(subscriber.email)
    if (!normalized) continue
    const storedEmail = subscriber.email
    const prior = index.get(normalized)
    if (prior && prior !== storedEmail) {
      throw new Error('Multiple subscriber records normalize to the same email; recipient eligibility is ambiguous')
    }
    index.set(normalized, storedEmail)
  }
  return index
}

async function sendMonthlyEditorial(slug) {
  const sender = validateNewsletterSender(process.env.NEWSLETTER_FROM)
  if (!sender.ok) throw new Error(sender.reason)
  if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY is not configured')

  const editorial = loadPublishedEditorial(slug)
  const articleUrl = SITE_URL + '/editorial/' + encodeURIComponent(slug)
  const live = await fetch(articleUrl, { method: 'GET', redirect: 'follow' })
  if (!live.ok || !isCanonicalEditorialUrl(live.url, articleUrl) || /404|not-found/i.test(live.url)) {
    throw new Error('Canonical editorial page is not publicly available; send blocked')
  }

  const supabase = getServerSupabase()
  const subscribers = await fetchAllPages(
    cursor => {
      let query = supabase.from('subscribers').select('email').not('confirmed_at', 'is', null)
      if (cursor) query = query.gt('email', cursor)
      return query
    },
    'Subscriber eligibility check failed'
  )

  const subscriberByEmail = buildSubscriberIndex(subscribers)
  const recipients = [...subscriberByEmail.keys()]
  if (!recipients.length) return { status: 'skipped', reason: 'no eligible confirmed subscribers', sent: 0 }

  const rows = recipients.map(email => ({ editorial_slug: slug, email, status: 'queued' }))
  for (let offset = 0; offset < rows.length; offset += PAGE_SIZE) {
    const { error: queueError } = await supabase
      .from('pulse_editorial_email_sends')
      .upsert(rows.slice(offset, offset + PAGE_SIZE), { onConflict: 'editorial_slug,email', ignoreDuplicates: true })
    if (queueError) throw new Error('Editorial send ledger unavailable: ' + queueError.message)
  }

  const existing = await fetchAllPages(
    cursor => {
      let query = supabase.from('pulse_editorial_email_sends').select('email,status').eq('editorial_slug', slug)
      if (cursor) query = query.gt('email', cursor)
      return query
    },
    'Editorial send ledger read failed'
  )

  // A prior in-flight send may have reached the provider before a function crash.
  // Never resend it automatically: reconcile it manually to avoid duplicate mail.
  const uncertain = (existing || []).filter(row => row.status === 'sending')
  if (uncertain.length) {
    throw new Error('Found ' + uncertain.length + ' unresolved in-flight send record(s); automatic retry blocked')
  }

  const resend = new Resend(process.env.RESEND_API_KEY)
  let sent = 0
  let failed = 0
  let skipped = 0
  let attempted = 0
  const sendableRows = (existing || []).filter(item => canClaimDelivery(item.status))
  // Render the edition once per invocation, not once for every recipient.
  // This keeps identical HTML output while avoiding repeated Markdown parsing.
  const renderedHtml = await renderEditorialMarkdown(editorial.markdown)
  const deadline = Date.now() + 45 * 1000
  for (const row of sendableRows) {
    if (Date.now() >= deadline) break
    const storedEmail = subscriberByEmail.get(row.email)
    if (!storedEmail) {
      // The address is no longer in the confirmed recipient snapshot.
      const { error: skipError } = await supabase.from('pulse_editorial_email_sends')
        .update({ status: 'skipped', updated_at: new Date().toISOString() })
        .eq('editorial_slug', slug).eq('email', row.email).in('status', ['queued', 'failed'])
      if (skipError) throw new Error('Could not record unsubscribe exclusion: ' + skipError.message)
      skipped += 1
      attempted += 1
      continue
    }

    // Claim first so a concurrent invocation cannot pass its own consent check
    // and send while this invocation is rechecking the subscriber record.
    const { data: claimed, error: claimError } = await supabase
      .from('pulse_editorial_email_sends')
      .update({ status: 'sending', updated_at: new Date().toISOString() })
      .eq('editorial_slug', slug)
      .eq('email', row.email)
      .in('status', ['queued', 'failed'])
      .select('email')
    if (claimError) throw new Error('Could not claim editorial recipient: ' + claimError.message)
    if (!claimed || claimed.length === 0) continue
    attempted += 1

    // Recheck consent after claiming, using the exact stored address. This
    // narrows the unsubscribe race window; the external provider call itself
    // cannot be made atomic with a database unsubscribe transaction.
    const { data: stillSubscribed, error: consentError } = await supabase
      .from('subscribers').select('email').eq('email', storedEmail).not('confirmed_at', 'is', null).maybeSingle()
    if (consentError) throw new Error('Could not recheck subscriber consent: ' + consentError.message)
    if (shouldSkipUnconfirmedSubscriber(stillSubscribed)) {
      const { error: skipError } = await supabase.from('pulse_editorial_email_sends')
        .update({ status: 'skipped', updated_at: new Date().toISOString() })
        .eq('editorial_slug', slug).eq('email', row.email).eq('status', 'sending')
      if (skipError) throw new Error('Could not record unsubscribe exclusion: ' + skipError.message)
      skipped += 1
      continue
    }

    const email = row.email
    let providerAccepted = false
    let providerRejected = false
    let providerCallStarted = false
    try {
      const payload = await buildEditorialEmail({ editorial, email, renderedHtml })
      providerCallStarted = true
      const result = await resend.emails.send({
        from: process.env.NEWSLETTER_FROM,
        to: email,
        replyTo: process.env.NEWSLETTER_REPLY_TO || 'hello@pulseaibrief.com',
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
        headers: {
          'List-Unsubscribe': '<' + payload.unsubscribe + '>',
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      }, { idempotencyKey: 'editorial-' + crypto.createHash('sha256').update(slug + ':' + email).digest('hex') })
      if (result?.error) {
        providerRejected = true
        throw new Error(result.error.message || 'Resend rejected the message')
      }
      providerAccepted = true
      if (!result?.data?.id) throw new Error('Resend did not return a message ID; delivery status is uncertain')
      const { error: updateError } = await supabase
        .from('pulse_editorial_email_sends')
        .update({ status: 'sent', resend_id: result?.data?.id || null, sent_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('editorial_slug', slug).eq('email', email).eq('status', 'sending')
      if (updateError) throw new Error('Email accepted but ledger update failed; do not retry blindly: ' + updateError.message)
      sent += 1
    } catch (error) {
      // Only a definite provider rejection is retryable. Transport errors and ambiguous
      // responses stay in 'sending' for manual reconciliation to prevent duplicate delivery.
      if (classifyProviderOutcome({ providerCallStarted, providerAccepted, providerRejected }) === 'failed') {
        // Rendering/configuration failures happened before contacting Resend and are
        // safe to retry. Only a started provider call with an ambiguous outcome stays
        // in 'sending' for manual reconciliation.
        const { error: failureUpdateError } = await supabase.from('pulse_editorial_email_sends')
          .update({ status: 'failed', updated_at: new Date().toISOString() })
          .eq('editorial_slug', slug).eq('email', email).eq('status', 'sending')
        if (failureUpdateError) {
          console.error('Could not mark pre-send/provider rejection as failed:', failureUpdateError.message)
        }
      }
      failed += 1
    }
  }
  const pending = Math.max(0, sendableRows.length - attempted)
  return { status: failed || pending ? 'partial' : 'ok', sent, failed, pending, skipped, eligible: recipients.length }
}

module.exports = { PAGE_SIZE, fetchAllPages, isCanonicalEditorialUrl, loadPublishedEditorial, renderEditorialMarkdown, buildEditorialEmail, buildSubscriberIndex, sendMonthlyEditorial }
