import { useState } from 'react'
import Link from 'next/link'

const primaryLinks = [
  { href: '/daily', label: 'Daily Pulse' },
  { href: '/deep-dives', label: 'Deep Dives' },
  { href: '/reviews', label: 'Reviews' },
  { href: '/editorial', label: 'Editorial' },
  { href: '/blog', label: 'Blog' },
  { href: '/guest-post', label: 'Guest Post' },
  { href: '/topics', label: 'Topics' },
  { href: '/about', label: 'About' },
  { href: '/pricing', label: 'Pro' },
]

export function SiteHeader({ active = '' }) {
  const [open, setOpen] = useState(false)
  return (
    <header className="site-masthead">
      <div className="site-utility">
        <span className="site-dateline">
          {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}
          <span className="site-dateline-loc"> • Mumbai / IST</span>
        </span>
        <span className="site-edition">Daily Morning Edition</span>
      </div>

      <div className="site-masthead-inner">
        <div className="site-masthead-left">
          <p className="site-vol">Vol. IV • Issue 347</p>
          <p className="site-tagline">Independent AI Systems Journalism</p>
        </div>
        <div className="site-masthead-center">
          <Link href="/" className="site-wordmark" aria-label="PulseAI home">
            Pulse<span className="site-wordmark-ai">AI</span>
          </Link>
          <p className="site-wordmark-sub">The Intelligence &amp; Systems Review</p>
        </div>
        <div className="site-masthead-right">
          <Link href="/signin" className="site-signin">Member Sign In</Link>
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
      <div>
        <Link href="/" className="site-footer-brand">PulseAI</Link>
        <p>AI and technology coverage for curious professionals.</p>
      </div>
      <nav aria-label="Footer navigation" className="site-footer-links">
        <Link href="/contact">Contact</Link>
        <Link href="/editorial-policy">Editorial Policy</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/refund">Refunds</Link>
      </nav>
      <p className="site-footer-note">Third-party stories remain the property of their respective publishers.</p>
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