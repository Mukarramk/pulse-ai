import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'

export default function Unsubscribe() {
  const router = useRouter()
  const { email, token, invalid } = router.query
  const [status, setStatus] = useState('idle') // idle | loading | error

  const confirm = async () => {
    setStatus('loading')
    try {
      const res = await fetch(
        `/api/unsubscribe?email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`,
        { method: 'POST' }
      )
      if (!res.ok) throw new Error('failed')
      router.push('/unsubscribed')
    } catch {
      setStatus('error')
    }
  }

  const valid = router.isReady && email && token && !invalid

  return (
    <>
      <Head>
        <title>Unsubscribe — PulseAI</title>
        <meta name="robots" content="noindex" />
      </Head>
      <div className="container">
        <header className="header">
          <Link href="/" className="logo">
            <span className="logo-mark">P</span>
            <span className="logo-text">PulseAI</span>
          </Link>
        </header>
        <div className="article-shell" style={{ textAlign: 'center', padding: '64px 32px' }}>
          {!router.isReady ? null : valid ? (
            <>
              <h1 className="article-title">Unsubscribe from PulseAI?</h1>
              <p style={{ fontSize: '16px', color: 'var(--muted)', margin: '16px 0 32px' }}>
                {email} will stop receiving the daily brief.
              </p>
              <button
                onClick={confirm}
                disabled={status === 'loading'}
                style={{ background: '#0a0a0a', color: 'white', border: 'none', padding: '12px 28px', borderRadius: '8px', fontWeight: 700, fontSize: '15px', cursor: 'pointer', fontFamily: 'inherit' }}
              >
                {status === 'loading' ? 'Unsubscribing…' : 'Yes, unsubscribe me'}
              </button>
              {status === 'error' && (
                <p role="alert" style={{ color: '#b91c1c', marginTop: '16px', fontSize: '14px' }}>
                  Something went wrong. Please try again, or reply to any PulseAI email.
                </p>
              )}
              <p style={{ marginTop: '24px' }}><Link href="/" className="back-link">No, keep me subscribed</Link></p>
            </>
          ) : (
            <>
              <h1 className="article-title">This link is not valid</h1>
              <p style={{ fontSize: '16px', color: 'var(--muted)', margin: '16px 0 32px' }}>
                Use the unsubscribe link from your latest PulseAI email, or reply to it and we will remove you.
              </p>
              <Link href="/" className="back-link">← Back to PulseAI</Link>
            </>
          )}
        </div>
      </div>
    </>
  )
}
