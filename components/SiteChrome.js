import Link from 'next/link'
import { useState, useEffect } from 'react'

const primaryLinks = [
  { href: '/daily', label: 'Daily Pulse' },
  { href: '/deep-dives', label: 'Deep Dives' },
  { href: '/reviews', label: 'Reviews' },
  { href: '/interviews', label: 'Interviews' },
  { href: '/editorial', label: 'Editorial' },
  { href: '/blog', label: 'Blog' },
  { href: '/guest-post', label: 'Guest Post' },
  { href: '/topics', label: 'Topics' },
  { href: '/trackers', label: 'Trackers' },
  { href: '/about', label: 'About' },
  { href: '/pricing', label: 'Pro' },
]

export function SiteHeader({ active = '' }) {
  const [open, setOpen] = useState(false)
  // The reader's own city and local time. Set after mount so cached pages never show a stale value.
  const [place, setPlace] = useState('')
  const [stamp, setStamp] = useState('')
  useEffect(() => {
    let tz = ''
    let city = ''
    let timer
    const validTz = z => { try { new Intl.DateTimeFormat('en-IN', { timeZone: z }); return true } catch { return false } }
    const tick = () => {
      try {
        const opts = tz ? { timeZone: tz } : {}
        const d = new Date()
        const day = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', ...opts })
        const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, ...opts })
        setStamp(`${day} · ${time}`)
      } catch {}
    }
    const start = () => {
      if (!tz) { try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch {} }
      // No city from the network: use the city part of the device time zone, e.g. Asia/Calcutta -> Calcutta.
      const legacy = { Calcutta: 'Kolkata', Saigon: 'Ho Chi Minh City', Katmandu: 'Kathmandu', Rangoon: 'Yangon', Kiev: 'Kyiv' }
      const fromTz = tz.includes('/') ? tz.split('/').pop().replace(/_/g, ' ') : ''
      setPlace(city || legacy[fromTz] || fromTz)
      tick()
      timer = setInterval(tick, 30000)
    }
    let cached = null
    try { cached = JSON.parse(sessionStorage.getItem('pulse_geo') || 'null') } catch {}
    if (cached) {
      city = cached.city || ''
      tz = cached.timeZone && validTz(cached.timeZone) ? cached.timeZone : ''
      start()
    } else {
      fetch('/api/geo').then(r => r.json()).then(d => {
        city = (d && d.city) || ''
        tz = d && d.timeZone && validTz(d.timeZone) ? d.timeZone : ''
        try { sessionStorage.setItem('pulse_geo', JSON.stringify({ city, timeZone: tz })) } catch {}
      }).catch(() => {}).finally(start)
    }
    return () => { if (timer) clearInterval(timer) }
  }, [])
  return (
    <header className="site-masthead">
      <div className="site-utility">
        <span className="site-dateline">{place ? `${place} · ` : ''}{stamp || '\u00a0'}</span>
        <span className="site-edition">Daily edition</span>
      </div>

      <div className="site-masthead-inner">
        <div className="site-masthead-left">
          <p className="site-tagline">Independent AI systems journalism</p>
        </div>
        <div className="site-masthead-center">
          <Link href="/" className="site-wordmark" aria-label="PulseAI home">
            Pulse<span className="site-wordmark-ai">AI</span>
          </Link>
          <p className="site-wordmark-sub">The Intelligence &amp; Systems Review</p>
        </div>
        <div className="site-masthead-right">
          <Link href="/signin" className="site-signin">Member sign in</Link>
          <Link href="/pricing" className="site-subscribe-pro">Subscribe Pro</Link>
        </div>
      </div>

      <button
        type="button"
        className="site-menu-button"
        aria-expanded={open}
        aria-controls="site-nav"
        onClick={() => setOpen(o => !o)}
      >
        {open ? 'Close' : 'Menu'}
      </button>
      <nav id="site-nav" className={open ? 'site-nav is-open' : 'site-nav'} aria-label="Main navigation" onClick={() => setOpen(false)}>
        {primaryLinks.map(item => (
          <Link key={item.href} href={item.href} aria-current={active === item.href ? 'page' : undefined} className={active === item.href ? 'site-nav-link is-active' : 'site-nav-link'}>
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-grid">
        <div>
          <Link href="/" className="site-footer-brand">Pulse<span className="site-wordmark-ai">AI</span></Link>
          <p>The Intelligence &amp; Systems Review. AI and technology coverage for engineers, product leaders and founders.</p>
        </div>
        <nav aria-label="Sections" className="site-footer-col">
          <h2 className="site-footer-heading">Sections</h2>
          <Link href="/daily">Daily Pulse</Link>
          <Link href="/deep-dives">Deep Dives</Link>
          <Link href="/reviews">Reviews</Link>
          <Link href="/interviews">Interviews</Link>
          <Link href="/editorial">Editorial</Link>
          <Link href="/trackers">AI &amp; Policy Trackers</Link>
          <Link href="/pricing">Membership and pricing</Link>
        </nav>
        <nav aria-label="Policies" className="site-footer-col">
          <h2 className="site-footer-heading">About and policies</h2>
          <Link href="/about">About</Link>
          <Link href="/editorial-policy">Editorial policy</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/refund">Refunds</Link>
          <Link href="/advertise">Advertise</Link>
          <Link href="/contact">Contact</Link>
        </nav>
      </div>
      <p className="site-footer-note">&copy; {new Date().getFullYear()} PulseAI. Third-party stories remain the property of their respective publishers.</p>
    </footer>
  )
}

export default function SiteChrome({ active, children }) {
  return (
    <div className="container site-container">
      <a href="#page-main" className="skip-link">Skip to content</a>
      <SiteHeader active={active} />
      <main id="page-main">{children}</main>
      <SiteFooter />
    </div>
  )
}
