import Head from 'next/head'
import Link from 'next/link'
import { useState, useMemo, useEffect, Fragment } from 'react'
import AdSlot from '../components/AdSlot'
import { getServerSupabase } from '../lib/supabase'
import PricingPlans from '../components/PricingPlans'
import { SiteHeader, SiteFooter } from '../components/SiteChrome'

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
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
}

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
      <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
      <button type="submit" className="subscribe-button" disabled={status.type === 'loading'}>
        {status.type === 'loading' ? 'Subscribing...' : 'Subscribe'}
      </button>
    </form>
  )
}

export default function Home({ articles, pulse }) {
  const [tab, setTab] = useState('All')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [subStatus, setSubStatus] = useState({ type: '', message: '' })
  const [role, setRole] = useState('engineer')
  const [userEmail, setUserEmail] = useState('')
  const [mounted, setMounted] = useState(false)
  const consentGranted = mounted && typeof window !== 'undefined' && localStorage.getItem('pulse_consent') === 'granted'

  useEffect(() => {
    setMounted(true)
    try {
      const savedRole = localStorage.getItem('pulse_role')
      if (savedRole && ROLES.some(r => r.id === savedRole)) setRole(savedRole)
      const savedEmail = localStorage.getItem('pulse_email')
      if (savedEmail) setUserEmail(savedEmail)
    } catch {}
  }, [])

  const filtered = useMemo(() => {
    if (tab === 'All') return articles
    return articles.filter(a => a.category === tab)
  }, [tab, articles])

  const shown = filtered.slice(0, visible)
  const hasPulse = pulse && Object.values(pulse).some(Boolean)
  const roleInfo = ROLES.find(r => r.id === role) || ROLES[0]

  function handleRoleChange(id) {
    setRole(id)
    try { localStorage.setItem('pulse_role', id) } catch {}
  }

  function handleTab(c) {
    setTab(c)
    setVisible(PAGE_SIZE)
  }

  async function handleSubscribe(e) {
    e.preventDefault()
    const form = e.target
    const email = form.email.value.trim()
    const website = form.website.value
    if (!email) return
    setSubStatus({ type: 'loading', message: '' })
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, website }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Something went wrong')
      setSubStatus({ type: 'success', message: 'Check your inbox to confirm your subscription.' })
      try { localStorage.setItem('pulse_email', email) } catch {}
    } catch (err) {
      setSubStatus({ type: 'error', message: err.message })
    }
  }

  function playAudioBrief() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance("Today's Pulse. The most important AI and tech stories, in five minutes.")
      window.speechSynthesis.speak(utter)
    }
  }

  const successBox = subStatus.type === 'success' ? <div className="form-success">{subStatus.message}</div> : null
  const errorBox = subStatus.type === 'error' ? <div className="form-error">{subStatus.message}</div> : null

  return (
    <>
      <Head>
        <title>PulseAI — AI &amp; Tech for Busy Professionals</title>
        <meta name="description" content="PulseAI curates the most important AI and tech stories every day, so busy professionals can stay informed in 5 minutes." />
        <meta property="og:title" content="PulseAI — AI &amp; Tech for Busy Professionals" />
        <meta property="og:description" content="The most important AI and tech stories for engineers, product managers and founders — in 5 minutes." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </Head>

      <a href="#main" className="skip-link">Skip to stories</a>

      <div className="container">
        <SiteHeader />

        <section className="intro" id="subscribe">
          <h1 className="intro-title">AI and tech, curated for busy professionals</h1>
          <p className="intro-sub">The most important stories for engineers, product managers, and founders — in 5 minutes.</p>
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

        <div className="broadsheet-3col">
          <div className="broadsheet-pulse-col">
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
          </div>

          <div className="broadsheet-cover-col">
            <div className="broadsheet-cover-placeholder">
              <span className="broadsheet-cover-kicker">Cover Dispatch • Compute &amp; Infra</span>
              <h2 className="broadsheet-cover-title">The Great Inference Split: Why Frontier Labs Are Separating Prefill GPUs from Memory-Bound Decode Silicon</h2>
              <p className="broadsheet-cover-sub">As reasoning models stretch context windows past 200,000 tokens, monolithic GPU clusters are hitting a memory-bandwidth wall.</p>
              <p className="broadsheet-cover-meta">By Mukarram K. • 13 Dec 2026 • 8 min read</p>
            </div>
          </div>

          <div className="broadsheet-rail-col">
            <div className="broadsheet-rail-head">
              <h2 className="section-label">Pro Deep Dives</h2>
              <span className="broadsheet-rail-badge">Member Research</span>
            </div>
            <ul className="broadsheet-rail-list">
              <li><a href="/deep-dives">AI Vendor Economics: Gross Margin Reality Behind Coding &amp; Support Agents</a><span>Unit Economics • 2,400 words</span></li>
              <li><a href="/deep-dives">Production Retrieval at 50M Documents: Hybrid Lexical-Dense Pipelines That Survive Audits</a><span>Architecture • 3,100 words</span></li>
              <li><a href="/deep-dives">DPDP Act &amp; Cross-Border Inference: A CTO's Playbook for Zero-Retention API Contracts</a><span>Procurement • 1,950 words</span></li>
            </ul>
          </div>
        </div>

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
                            <img src={a.imageUrl} alt="" loading="lazy" className="card-image" />
                          </div>
                        )}
                        <div className="category-badge">{a.category}</div>
                        <h3 className="card-title"><Link href={`/article/${a.id}`}>{a.title}</Link></h3>
                        <p className="meta"><TimeLabel date={a.pubDate} mounted={mounted} /> · {a.source}</p>
                        {snippet ? <div className="feed-excerpt"><span className="feed-excerpt-label">PulseAI brief</span><p className="summary">{snippet}</p></div> : null}
                        <div className="card-footer">
                          <Link href={`/article/${a.id}`} className="read-more" aria-label={`Read: ${a.title}`}>Read →</Link>
                          {consentGranted && idx % 6 === 5 ? <AdSlot slot="in-feed" /> : null}
                        </div>
                      </article>
                    </Fragment>
                  )
                })}
              </div>
              {visible < filtered.length && (
                <button type="button" className="load-more" onClick={() => setVisible(v => v + PAGE_SIZE)}>Load more stories</button>
              )}
            </>
          )}
        </main>

        <section id="pricing" className="pricing-section" aria-labelledby="pricing-heading">
          <h2 id="pricing-heading" className="pricing-title">Go Premium with PulseAI Pro</h2>
          <p className="pricing-sub">Ad-free newsletter, story archive access, and Deep Dives. Start with a <strong>1-month free trial</strong> — cancel anytime.</p>
          <PricingPlans userEmail={userEmail} />
        </section>

        <SiteFooter />
      </div>
    </>
  )
}

export async function getStaticProps() {
  const articles = []
  const pulse = { Models: null, Tools: null, Money: null, Policy: null }
  try {
    const supabase = getServerSupabase()
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { data: stories, error: storyError } = await supabase.from('pulse_articles')
      .select('article_id, article_title, category, source, take_email, image_url, published_at, generated_at')
      .gte('published_at', cutoff)
      .order('published_at', { ascending: false })
      .limit(120)
    if (storyError) throw storyError
    ;(stories || []).forEach(row => articles.push({
      id: row.article_id,
      title: row.article_title,
      category: row.category,
      source: row.source,
      snippet: row.take_email,
      imageUrl: row.image_url,
      pubDate: row.published_at,
    }))

    const { data: takes } = await supabase
      .from('pulse_takes')
      .select('category, article_id, article_title, article_link, source, take, generated_at')
    ;(takes || []).forEach(t => {
      if (pulse[t.category]) return
      pulse[t.category] = {
        articleId: t.article_id,
        articleTitle: t.article_title,
        source: t.source,
        imageUrl: null,
        take: t.take,
        take_engineer: t.take,
        take_pm: t.take,
        take_founder: t.take,
        generatedAt: t.generated_at,
      }
    })
  } catch (err) {
    console.error('Supabase story fetch failed:', err.message)
  }
  return { props: { articles, pulse }, revalidate: 60 }
}