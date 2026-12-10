import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'

export default function Confirm() {
  const router = useRouter()
  const { email, token, invalid } = router.query
  const [status, setStatus] = useState('idle') // idle | loading | done | error

  const confirm = async () => {
    setStatus('loading')
    try {
      const res = await fetch(
        `/api/confirm?email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`,
        { method: 'POST' }
      )
      if (!res.ok) throw new Error('failed')
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  const valid = router.isReady && email && token && !invalid

  return (
    <>
      <Head>
        <title>Confirm subscription — PulseAI</title>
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
          {!router.isReady ? null : status === 'done' ? (
            <>
              <h1 className="article-title">You are subscribed</h1>
              <p style={{ fontSize: '16px', color: 'var(--muted)', margin: '16px 0 32px' }}>
                Your first PulseAI brief arrives with the next morning send.
              </p>
              <Link href="/" className="back-link">← Back to PulseAI</Link>
            </>
          ) : valid ? (
            <>
              <h1 className="article-title">Confirm your subscription</h1>
              <p style={{ fontSize: '16px', color: 'var(--muted)', margin: '16px 0 32px' }}>
                Send the daily PulseAI brief to {email}?
              </p>
              <button
                onClick={confirm}
                disabled={status === 'loading'}
                style={{ background: '#0a0a0a', color: 'white', border: 'none', padding: '12px 28px', borderRadius: '8px', fontWeight: 700, fontSize: '15px', cursor: 'pointer', fontFamily: 'inherit' }}
              >
                {status === 'loading' ? 'Confirming…' : 'Yes, subscribe me'}
              </button>
              {status === 'error' && (
                <p role="alert" style={{ color: '#b91c1c', marginTop: '16px', fontSize: '14px' }}>
                  Something went wrong. Please try again.
                </p>
              )}
            </>
          ) : (
            <>
              <h1 className="article-title">This link is not valid</h1>
              <p style={{ fontSize: '16px', color: 'var(--muted)', margin: '16px 0 32px' }}>
                Sign up again from the homepage and use the link in the newest email.
              </p>
              <Link href="/" className="back-link">← Back to PulseAI</Link>
            </>
          )}
        </div>
      </div>
    </>
  )
}
