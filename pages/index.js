import Head from 'next/head'
import Link from 'next/link'
import { useState, useMemo, useEffect , Fragment} from 'react'
import AdSlot from '../components/AdSlot'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { formatDate } from '../lib/format'
import { getServerSupabase } from '../lib/supabase'
import { SITE_URL } from '../lib/site'
import PricingPlans from '../components/PricingPlans'
import { SiteHeader, SiteFooter } from '../components/SiteChrome'

const CATEGORIES = ['All', 'Models', 'Tools', 'Money', 'Policy']
const PULSE_CATEGORIES = ['Models', 'Tools', 'Money', 'Policy']
const PAGE_SIZE = 24
const ROLES = [
  { id: 'founder', label: 'Founder', long: 'Founder', short: 'Founder' },
  { id: 'pm', label: 'Product Manager', long: 'Product Manager', short: 'PM' },
  { id: 'engineer', label: 'Engineer', long: 'Software Engineer', short: 'Engineer' },
]

function relativeTime(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.max(0, Math.floor(diff / 60000))
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d ago`
  return null
}

function absoluteDate(dateStr) {
  // Fixed locale and time zone so the server and browser render identical text.
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
}

// Server render and first client render use the absolute date (no hydration mismatch);
// after mount it switches to a relative time like "3h ago".
function TimeLabel({ date, mounted }) {
  return <>{(mounted && relativeTime(date)) || absoluteDate(date)}</>
}

function SubscribeForm({ idPrefix, status, onSubmit, style }) {
  return (
    <form className="subscribe-form" onSubmit={onSubmit} style={style}>
      <label htmlFor={`${idPrefix}-email`} className="sr-only">Email address</label>
      <input
        id={`${idPrefix}-email`}
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        required
        className="subscribe-input"
        disabled={status.type === 'loading'}
      />
      {/* Honeypot: hidden from people, filled in by bots */}
      <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
      <button type="submit" className="subscribe-button" disabled={status.type === 'loading'}>
        {status.type === 'loading' ? 'Subscribing...' : 'Subscribe'}
      </button>
    </form>
  )
}

export default function Home({ articles, pulse, deepDives = [] }) {
  const [tab, setTab] = useState('All')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [subStatus, setSubStatus] = useState({ type: '', message: '' })
  const [role, setRole] = useState('engineer')
  const [userEmail, setUserEmail] = useState('')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    try {
      const savedRole = localStorage.getItem('pulse_role')
      if (savedRole && ROLES.some(r => r.id === savedRole)) setRole(savedRole)
      const savedEmail = localStorage.getItem('pulse_email')
      if (savedEmail) setUserEmail(savedEmail)
    } catch {}
  }, [])

  const handleRoleChange = (newRole) => {
    setRole(newRole)
    try { localStorage.setItem('pulse_role', newRole) } catch {}
  }

  const handleTab = (c) => {
    setTab(c)
    setVisible(PAGE_SIZE)
  }

  const filtered = useMemo(() => (tab === 'All' ? articles : articles.filter(a => a.category === tab)), [articles, tab])
  const shown = filtered.slice(0, visible)
  const hasPulse = PULSE_CATEGORIES.some(c => pulse && pulse[c])
  const roleInfo = ROLES.find(r => r.id === role) || ROLES[0]

  const handleSubscribe = async (e) => {
    e.preventDefault()
    const form = e.target
    const email = form.email.value
    setSubStatus({ type: 'loading', message: 'Subscribing...' })

    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, website: form.website ? form.website.value : '' }),
      })
      const data = await res.json().catch(() => ({}))

      if (res.ok) {
        setSubStatus({ type: 'success', message: 'Almost done! Check your inbox and click the link to confirm your subscription.' })
        setUserEmail(email)
        try { localStorage.setItem('pulse_email', email) } catch {}
        form.reset()
      } else {
        setSubStatus({ type: 'error', message: data.error || 'Something went wrong. Please try again.' })
      }
    } catch {
      setSubStatus({ type: 'error', message: 'Network error. Please try again.' })
    }
  }

  const playAudioBrief = () => {
    if (!('speechSynthesis' in window)) {
      alert('Your browser does not support text-to-speech.')
      return
    }
    window.speechSynthesis.cancel()
    const items = PULSE_CATEGORIES.map(cat => {
      const item = pulse[cat]
      if (!item) return null
      const take = item[`take_${role}`] || item.take
      return `In ${cat} news: ${item.articleTitle}. Why it matters for a ${roleInfo.long}: ${take}`
    }).filter(Boolean)
    const fullText = ['Here is your PulseAI brief for today.', ...items, "That's your brief for today. Have a productive day."].join(' ')
    const utterance = new SpeechSynthesisUtterance(fullText)
    utterance.rate = 1.0
    utterance.pitch = 1.0
    window.speechSynthesis.speak(utterance)
  }

  const successBox = subStatus.type === 'success' && (
    <div className="subscribe-success" role="status" style={{ margin: 0 }}>{subStatus.message}</div>
  )
  const errorBox = subStatus.type === 'error' && (
    <p className="subscribe-error" role="alert">{subStatus.message}</p>
  )

  return (
    <>
      <Head>
        <title>PulseAI — AI & Tech for Busy Professionals</title>
        <meta name="description" content="PulseAI curates the most important AI and tech stories every day, so busy professionals can stay informed in 5 minutes." />
        <meta property="og:title" content="PulseAI — AI & Tech for Busy Professionals" />
        <meta property="og:description" content="The most important AI and tech stories for engineers, product managers and founders — in 5 minutes." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': [
            { '@type': 'WebSite', name: 'PulseAI', url: SITE_URL, description: 'Curated AI and tech news for busy professionals.' },
            { '@type': 'Organization', name: 'PulseAI', url: SITE_URL, logo: `${SITE_URL}/favicon.svg` },
          ],
        }) }} />
      </Head>

      <a href="#main" className="skip-link">Skip to stories</a>

      <div className="container">
        <SiteHeader />
        <AdSlot variant="leaderboard" slotId={process.env.NEXT_PUBLIC_ADSENSE_SLOT_HEADER} house />

        <section className="intro" id="subscribe">
          <h1 className="intro-title">
            AI and tech, curated for busy professionals
          </h1>
          <p className="intro-sub">
            The most important stories for engineers, product managers, and founders — in 5 minutes.
          </p>
          <p style={{ fontSize: '13px', color: 'var(--muted)', marginTop: '6px' }}>Built in India. Read worldwide.</p>

          <div style={{ marginTop: '24px', maxWidth: '480px' }}>
            {successBox || <SubscribeForm idPrefix="hero" status={subStatus} onSubmit={handleSubscribe} style={{ margin: 0, justifyContent: 'flex-start' }} />}
            {errorBox}
            <p style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '8px' }}>Get the daily AI pulse in your inbox. No spam.</p>
          </div>

          <div style={{ marginTop: '24px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span id="role-label" style={{ fontSize: '14px', fontWeight: 600, color: 'var(--muted)' }}>I am a:</span>
            <div role="group" aria-labelledby="role-label" className="role-toggle">
              {ROLES.map(r => (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={role === r.id}
                  className={`role-btn${role === r.id ? ' active' : ''}`}
                  onClick={() => handleRoleChange(r.id)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="broadsheet-lead">
        <div className="broadsheet-cover">
          {articles[0] ? (
            <>
              {articles[0].imageUrl && <img src={articles[0].imageUrl} alt={articles[0].title} className="broadsheet-cover-img" />}
              <span className="broadsheet-cover-kicker">Latest story &bull; {articles[0].category}</span>
              <h2 className="broadsheet-cover-title"><Link href={`/article/${articles[0].id}`}>{articles[0].title}</Link></h2>
              {articles[0].snippet && articles[0].snippet.trim().toLowerCase() !== articles[0].title.trim().toLowerCase() && (
                <p className="broadsheet-cover-sub">{articles[0].snippet}</p>
              )}
              <p className="broadsheet-cover-meta"><TimeLabel date={articles[0].pubDate} mounted={mounted} /> &bull; {articles[0].source}</p>
            </>
          ) : (
            <p className="broadsheet-rail-empty">Today&apos;s stories are on their way.</p>
          )}
        </div>

        <div className="broadsheet-rail-col">
          <div className="broadsheet-rail-head">
            <h2 className="section-label">Deep Dives</h2>
            <span className="broadsheet-rail-badge">Pro</span>
          </div>
          {deepDives.length ? (
            <ul className="broadsheet-rail-list">
              {deepDives.map(d => (
                <li key={d.slug}>
                  <Link href={`/deep-dives/${d.slug}`}>{d.title}</Link>
                  <span>{formatDate(d.date)} &bull; {d.minutes} min read</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="broadsheet-rail-empty">New Deep Dives are coming soon.</p>
          )}
        </div>
        </div>

        {hasPulse && (
            <section className="pulse-section" aria-labelledby="pulse-heading">
              <div className="section-header">
                <h2 className="section-label" id="pulse-heading">Today's Pulse</h2>
                <div className="section-actions">
                  <button type="button" onClick={playAudioBrief} className="listen-btn">🔊 Listen to Brief</button>
                  <span className="section-meta" style={{ margin: 0 }}>Curated for Busy Professionals</span>
                </div>
              </div>
              <div className="pulse-grid">
                {PULSE_CATEGORIES.map(cat => {
                  const item = pulse[cat]
                  if (!item) return null
                  const activeTake = item[`take_${role}`] || item.take
                  return (
                    <div className="pulse-card" key={cat}>
                      {item.imageUrl && (
                        <div className="card-image-wrapper">
                          <img src={item.imageUrl} alt={item.articleTitle} loading="lazy" className="card-image" />
                        </div>
                      )}
                      {Array.isArray(item.imageUrls) && item.imageUrls.length > 1 ? (
                        <div className="pulse-image-strip">
                          {item.imageUrls.slice(1, 3).map(url => <img key={url} src={url} alt={item.articleTitle + ' — additional image'} loading="lazy" />)}
                        </div>
                      ) : null}
                      <div className="pulse-card-header"><div className="category-badge">{cat}</div></div>
                      <h3 className="pulse-title">
                        <Link href={`/article/${item.articleId}`}>{item.articleTitle}</Link>
                      </h3>
                      <div className="pulse-content">
                        <span className="pulse-label">Why it matters to a {roleInfo.long.toLowerCase()}</span>
                        <p className="pulse-take">{activeTake}</p>
                      </div>
                      <div className="pulse-footer">
                        <span className="pulse-source">{item.source}</span>
                        <Link href={`/article/${item.articleId}`} className="pulse-read-more">Read Story →</Link>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

        <nav className="tabs pulse-category-tabs" aria-label="Categories">
          {CATEGORIES.map(c => (
            <button
              key={c}
              type="button"
              aria-pressed={c === tab}
              className={`tab ${c === tab ? 'active' : ''}`}
              onClick={() => handleTab(c)}
            >
              {c}
            </button>
          ))}
        </nav>

        <main id="main">
          {filtered.length === 0 ? (
            <div className="card"><p className="meta">No articles in this category yet. Check back soon.</p></div>
          ) : (
            <>
              <div className="grid">
                {shown.map((a, idx) => {
                  const snippet = a.snippet && a.snippet.trim().toLowerCase() !== a.title.trim().toLowerCase() ? a.snippet : ''
                  return (
                    <Fragment key={a.id}>
                      <article className="card">
                      {a.imageUrl && (
                        <div className="card-image-wrapper">
                          <img src={a.imageUrl} alt={a.title} loading="lazy" className="card-image" />
                        </div>
                      )}
                      <div className="category-badge">{a.category}</div>
                      <h3 className="card-title"><Link href={`/article/${a.id}`}>{a.title}</Link></h3>
                      <p className="meta"><TimeLabel date={a.pubDate} mounted={mounted} /> · {a.source}</p>
                      {snippet ? <div className="feed-excerpt"><span className="feed-excerpt-label">PulseAI brief</span><p className="summary">{snippet}</p></div> : null}
                      <div className="card-footer">
                        <Link href={`/article/${a.id}`} className="read-more" aria-label={`Read: ${a.title}`}>Read →</Link>
                      </div>
                    </article>
                      {(idx + 1) % 6 === 0 && (
                        <AdSlot variant="inline" slotId={process.env.NEXT_PUBLIC_ADSENSE_SLOT_INLINE || process.env.NEXT_PUBLIC_ADSENSE_INLINE_SLOT} />
                      )}
                    </Fragment>
                  )
                })}
              </div>
              {visible < filtered.length && (
                <div style={{ textAlign: 'center', marginTop: '32px' }}>
                  <button type="button" className="load-more" onClick={() => setVisible(v => v + PAGE_SIZE)}>
                    Show more stories
                  </button>
                </div>
              )}
            </>
          )}
        </main>

        <section className="subscribe-section">
          <h2 className="subscribe-title">Get the daily AI pulse in your inbox</h2>
          <p className="subscribe-sub">Join professionals. No spam.</p>
          {successBox || <SubscribeForm idPrefix="footer" status={subStatus} onSubmit={handleSubscribe} />}
          {errorBox}
        </section>

        <section id="pricing" className="pricing-section" aria-labelledby="pricing-heading">
          <h2 id="pricing-heading" className="pricing-title">Go Premium with PulseAI Pro</h2>
          <p className="pricing-sub">
            Ad-free newsletter and Deep Dives. Start with a <strong>1-month free trial</strong> — cancel anytime.
          </p>

          <PricingPlans userEmail={userEmail} />
        </section>

        <SiteFooter />
      </div>
    </>
  )
}


// Static page, rebuilt in the background at most every 30 minutes. Only the fields the page
// actually renders are sent to the browser.
export async function getStaticProps() {
  const articles = []
  const pulse = { Models: null, Tools: null, Money: null, Policy: null }
  try {
    const supabase = getServerSupabase()
    // Latest stories regardless of age, so the home page never goes blank on a quiet news day or
    // after a missed cron run.
    const { data: stories, error: storyError } = await supabase.from('pulse_articles')
      .select('article_id, article_title, category, source, take_email, image_url, published_at, generated_at')
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(60)
    if (storyError) throw storyError
    ;(stories || []).forEach(row => articles.push({
      id: row.article_id,
      title: row.article_title,
      category: row.category,
      pubDate: row.published_at || row.generated_at,
      source: row.source,
      imageUrl: row.image_url || null,
      snippet: row.take_email || '',
    }))

    const { data, error } = await supabase.from('pulse_takes').select('*')
    if (error) throw error
    ;(data || []).forEach(row => {
      pulse[row.category] = {
        articleId: row.article_id,
        articleTitle: row.article_title,
        source: row.source,
        take: row.take,
        take_engineer: row.take_engineer,
        take_pm: row.take_pm,
        take_founder: row.take_founder,
        imageUrl: row.image_url || null,
        imageUrls: Array.isArray(row.image_urls) ? row.image_urls.slice(0, 3) : (row.image_url ? [row.image_url] : []),
      }
    })
  } catch (err) {
    console.error('Supabase story fetch failed:', err && err.message ? err.message : err)
    // At runtime, rethrow so Next.js keeps serving the last good copy of the page instead of
    // caching an empty one. During `next build` there is no earlier copy, so fall through.
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw err
  }

  const deepDives = []
  try {
    const dir = path.join(process.cwd(), 'posts', 'deep-dives')
    if (fs.existsSync(dir)) {
      fs.readdirSync(dir).filter(f => f.endsWith('.md')).forEach(f => {
        const { data, content } = matter(fs.readFileSync(path.join(dir, f), 'utf8'))
        if (!data.title) return
        deepDives.push({ slug: f.replace(/\.md$/, ''), title: String(data.title), date: data.date ? String(data.date) : '', minutes: Math.max(1, Math.round(content.split(/\s+/).filter(Boolean).length / 220)) })
      })
      deepDives.sort((a, b) => new Date(b.date) - new Date(a.date))
    }
  } catch (err) {
    console.warn('Deep dive list failed:', err && err.message ? err.message : err)
  }

  return {
    props: { articles, pulse, deepDives: deepDives.slice(0, 3) },
    revalidate: 60,
  }
}
