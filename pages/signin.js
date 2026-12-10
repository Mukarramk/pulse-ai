import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'

export default function SignIn() {
  const router = useRouter()
  const [session, setSession] = useState(null) // null while checking
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState({ type: 'idle', message: '' })

  useEffect(() => {
    fetch('/api/check-premium')
      .then(r => r.json())
      .then(setSession)
      .catch(() => setSession({ signedIn: false, isPremium: false }))
    try {
      const saved = localStorage.getItem('pulse_email')
      if (saved) setEmail(saved)
    } catch {}
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setStatus({ type: 'loading', message: '' })
    try {
      const res = await fetch('/api/auth/request-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setStatus({ type: 'sent', message: '' })
      } else {
        setStatus({ type: 'error', message: data.error || 'Something went wrong. Please try again.' })
      }
    } catch {
      setStatus({ type: 'error', message: 'Network error. Please try again.' })
    }
  }

  const signOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    setSession({ signedIn: false, isPremium: false })
  }

  const expired = router.isReady && router.query.error === 'expired'

  return (
    <>
      <Head>
        <title>Sign in — PulseAI Pro</title>
        <meta name="robots" content="noindex" />
      </Head>
      <div className="container">
        <header className="header">
          <Link href="/" className="logo">
            <span className="logo-mark">P</span>
            <span className="logo-text">PulseAI</span>
          </Link>
          <Link href="/" className="back-link">← Home</Link>
        </header>

        <div className="article-shell" style={{ textAlign: 'center', padding: '48px 24px', maxWidth: '520px' }}>
          {session === null ? (
            <p className="meta">Loading…</p>
          ) : session.signedIn ? (
            <>
              <h1 className="article-title">You are signed in</h1>
              <p style={{ fontSize: '16px', color: 'var(--muted)', margin: '12px 0 8px' }}>{session.email}</p>
              <p style={{ fontSize: '15px', color: 'var(--muted)', margin: '0 0 28px' }}>
                {session.isPremium
                  ? 'Your PulseAI Pro membership is active.'
                  : 'This email does not have an active PulseAI Pro membership.'}
              </p>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                {session.isPremium
                  ? <Link href="/deep-dives" className="load-more" style={{ textDecoration: 'none' }}>Read Deep Dives</Link>
                  : <Link href="/#pricing" className="load-more" style={{ textDecoration: 'none' }}>See plans</Link>}
                <button type="button" className="load-more" onClick={signOut}>Sign out</button>
              </div>
            </>
          ) : status.type === 'sent' ? (
            <>
              <h1 className="article-title">Check your inbox</h1>
              <p style={{ fontSize: '16px', lineHeight: 1.7, color: 'var(--muted)', margin: '16px 0 0' }}>
                If <strong>{email}</strong> has an active PulseAI Pro membership, we have sent a sign-in link. It works for 15 minutes.
              </p>
              <p style={{ fontSize: '14px', color: 'var(--muted)', margin: '16px 0 0' }}>
                Nothing arrived? Check spam, or confirm you used the email you subscribed with.
              </p>
            </>
          ) : (
            <>
              <h1 className="article-title">Sign in to PulseAI Pro</h1>
              <p style={{ fontSize: '16px', color: 'var(--muted)', margin: '12px 0 28px' }}>
                Enter the email you subscribed with and we will send you a one-time sign-in link. No password needed.
              </p>
              {expired && (
                <p role="alert" style={{ color: '#b91c1c', fontSize: '14px', margin: '0 0 16px' }}>
                  That sign-in link has expired or is not valid. Request a new one below.
                </p>
              )}
              <form className="subscribe-form" onSubmit={submit} style={{ margin: 0 }}>
                <label htmlFor="signin-email" className="sr-only">Email address</label>
                <input
                  id="signin-email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  className="subscribe-input"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  disabled={status.type === 'loading'}
                />
                <button type="submit" className="subscribe-button" disabled={status.type === 'loading'}>
                  {status.type === 'loading' ? 'Sending…' : 'Email me a link'}
                </button>
              </form>
              {status.type === 'error' && (
                <p role="alert" className="subscribe-error">{status.message}</p>
              )}
              <p style={{ fontSize: '14px', color: 'var(--muted)', margin: '24px 0 0' }}>
                Not a member yet? <Link href="/#pricing" style={{ color: '#2563eb', fontWeight: 700 }}>Start a free trial</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </>
  )
}
