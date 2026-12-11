import Head from 'next/head'
import Link from 'next/link'
import { useState, useMemo, useEffect } from 'react'
import { fetchAllFeeds } from '../lib/rss'
import { getServerSupabase } from '../lib/supabase'
import PremiumButton from '../components/PremiumButton'

const CATEGORIES = ['All', 'Models', 'Tools', 'Money', 'Policy']
const PULSE_CATEGORIES = ['Models', 'Tools', 'Money', 'Policy']
const PAGE_SIZE = 24
const ROLES = [
  { id: 'engineer', label: 'Engineer', long: 'Software Engineer', short: 'Engineer' },
  { id: 'pm', label: 'Product Manager', long: 'Product Manager', short: 'PM' },
  { id: 'founder', label: 'Founder', long: 'Founder', short: 'Founder' },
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

function PlanCard({ label, price, unit, note, planType, userEmail, highlight }) {
  return (
    <div className={`plan-card${highlight ? ' plan-card-best' : ''}`}>
      {highlight && <div className="plan-badge">BEST VALUE</div>}
      <div className="plan-label">{label}</div>
      <div className="plan-price">{price}<span>{unit}</span></div>
      <p className="plan-note">{note}</p>
      <PremiumButton planType={planType} userEmail={userEmail} />
    </div>
  )
}

export default function Home({ articles, pulse }) {
  const [tab, setTab] = useState('All')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [subStatus, setSubStatus] = useState({ type: '', message: '' })
  const [role, setRole] = useState('engineer')
  const [userEmail, setUserEmail] = useState('')
  const [mounted, setMounted] = useState(false)
  const [country, setCountry] = useState('IN')

  useEffect(() => {
    setMounted(true)
    try {
      const savedRole = localStorage.getItem('pulse_role')
      if (savedRole && ROLES.some(r => r.id === savedRole)) setRole(savedRole)
      const savedEmail = localStorage.getItem('pulse_email')
      if (savedEmail) setUserEmail(savedEmail)
    } catch {}
    // Country decides pricing. Fetched on the client so the page itself can be cached.
    fetch('/api/geo')
      .then(r => r.json())
      .then(d => d && d.country && setCountry(d.country))
      .catch(() => {})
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
      </Head>

      <a href="#main" className="skip-link">Skip to stories</a>

      <div className="container">
        <header className="header">
          <Link href="/" className="logo">
            <span className="logo-mark">P</span>
            <span className="logo-text">PulseAI</span>
          </Link>
          <nav className="header-nav" aria-label="Main">
            <Link href="/daily" className="read-more">Daily Pulse</Link>
            <Link href="/deep-dives" className="read-more">Deep Dives</Link>
            <Link href="/editorial" className="read-more">Editorial</Link>
            <Link href="/blog" className="read-more">Guest Blog</Link>
            <Link href="/topics" className="read-more">Topics</Link>
            <Link href="/about" className="read-more">About</Link>
            <a href="#pricing" className="read-more">Pro</a>
            <Link href="/signin" className="read-more">Sign in</Link>
          </nav>
        </header>

        <section className="intro" id="subscribe">
          <h1 className="intro-title">
            AI & Tech, <span className="gradient-text">curated for busy professionals</span>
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
                        <img src={item.imageUrl} alt="" loading="lazy" className="card-image" />
                      </div>
                    )}
                    <div className="pulse-card-header"><div className="category-badge">{cat}</div></div>
                    <h3 className="pulse-title">
                      <Link href={`/article/${item.articleId}`}>{item.articleTitle}</Link>
                    </h3>
                    <div className="pulse-content">
                      <span className="pulse-label">Why it matters ({roleInfo.short}):</span>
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

        <nav className="tabs" aria-label="Categories">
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
                {shown.map(a => {
                  const snippet = a.snippet && a.snippet.trim().toLowerCase() !== a.title.trim().toLowerCase() ? a.snippet : ''
                  return (
                    <article className="card" key={a.id}>
                      {a.imageUrl && (
                        <div className="card-image-wrapper">
                          <img src={a.imageUrl} alt="" loading="lazy" className="card-image" />
                        </div>
                      )}
                      <div className="category-badge">{a.category}</div>
                      <h3 className="card-title"><Link href={`/article/${a.id}`}>{a.title}</Link></h3>
                      <p className="meta"><TimeLabel date={a.pubDate} mounted={mounted} /> · {a.source}</p>
                      {snippet ? <div className="feed-excerpt"><span className="feed-excerpt-label">Publisher feed excerpt</span><p className="summary">{snippet}</p></div> : null}
                      <div className="card-footer">
                        <Link href={`/article/${a.id}`} className="read-more" aria-label={`Read: ${a.title}`}>Read →</Link>
                      </div>
                    </article>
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
            Ad-free newsletter, story archive access, and Deep Dives. Start with a <strong>1-month free trial</strong> — cancel anytime.
          </p>

          {country === 'IN' ? (
            <>
              <p className="pricing-region">🇮🇳 Pricing in Indian rupees (₹)</p>
              <div className="plan-grid">
                <PlanCard label="Monthly" price="₹199" unit="/month" note="Billed monthly after 30-day trial" planType="monthly" userEmail={userEmail} />
                <PlanCard label="Annual" price="₹1,999" unit="/year" note="2 months free · billed yearly after 30-day trial" planType="annual" userEmail={userEmail} highlight />
              </div>
            </>
          ) : (
            <div className="plan-card" style={{ maxWidth: '520px', margin: '0 auto', textAlign: 'center' }}>
              <div className="plan-label">Coming soon outside India</div>
              <p className="plan-note" style={{ margin: '8px 0 16px' }}>
                PulseAI Pro is currently available to readers in India. Subscribe to the free daily brief and we will tell you when international plans open.
              </p>
              <a href="#subscribe" className="load-more" style={{ display: 'inline-block', textDecoration: 'none' }}>Subscribe to the free brief</a>
            </div>
          )}
        </section>

        <footer className="footer">
          <p style={{ margin: '0 0 8px' }}>PulseAI aggregates headlines from public RSS feeds. All content belongs to the original publishers.</p>
          <p style={{ margin: '0 0 8px', fontSize: '13px', color: 'var(--muted)' }}>
            <Link href="/contact" style={{ color: 'var(--muted)', textDecoration: 'underline' }}>Contact</Link>
            <span style={{ margin: '0 10px' }}>·</span>
            <Link href="/editorial-policy" style={{ color: 'var(--muted)', textDecoration: 'underline' }}>Editorial Policy</Link>
            <span style={{ margin: '0 10px' }}>·</span>
            <Link href="/terms" style={{ color: 'var(--muted)', textDecoration: 'underline' }}>Terms</Link>
            <span style={{ margin: '0 10px' }}>·</span>
            <Link href="/privacy" style={{ color: 'var(--muted)', textDecoration: 'underline' }}>Privacy</Link>
            <span style={{ margin: '0 10px' }}>·</span>
            <Link href="/refund" style={{ color: 'var(--muted)', textDecoration: 'underline' }}>Refunds</Link>
          </p>
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--muted)' }}>© 2026 PulseAI. All rights reserved.</p>
        </footer>
      </div>
    </>
  )
}

function toSnippet(html) {
  const plain = (html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  return plain.length > 180 ? plain.slice(0, 180) + '…' : plain
}

// Static page, rebuilt in the background at most every 30 minutes. Only the fields the page
// actually renders are sent to the browser.
export async function getStaticProps() {
  const articles = await fetchAllFeeds().catch((err) => {
    console.warn('fetchAllFeeds failed:', err?.message || err)
    return []
  })

  const pulse = { Models: null, Tools: null, Money: null, Policy: null }
  try {
    const supabase = getServerSupabase()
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
      }
    })
  } catch (err) {
    console.warn('Supabase fetch failed:', err?.message || err)
  }

  return {
    props: {
      articles: articles.slice(0, 120).map(a => ({
        id: a.id,
        title: a.title,
        category: a.category,
        pubDate: a.pubDate,
        source: a.source,
        imageUrl: a.imageUrl,
        snippet: toSnippet(a.content),
      })),
      pulse,
    },
    revalidate: 1800,
  }
}
