import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'
import SiteChrome from '../../components/SiteChrome'

export default function SignInContinue() {
  const router = useRouter()
  const { token } = router.query
  const [status, setStatus] = useState('idle') // idle | loading | error

  const go = async () => {
    setStatus('loading')
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      if (!res.ok) throw new Error('failed')
      window.location.assign('/deep-dives')
    } catch {
      setStatus('error')
    }
  }

  return (
    <>
      <Head>
        <title>Sign in — PulseAI</title>
        <meta name="robots" content="noindex" />
        <meta name="referrer" content="no-referrer" />
      </Head>
      <SiteChrome>
        <div className="article-shell" style={{ textAlign: 'center', padding: '64px 32px' }}>
          <h1 className="article-title">Finish signing in</h1>
          <p style={{ fontSize: '16px', color: 'var(--muted)', margin: '16px 0 32px' }}>
            Continue to PulseAI on this device.
          </p>
          <button
            onClick={go}
            disabled={!router.isReady || !token || status === 'loading'}
            style={{ background: '#0a0a0a', color: 'white', border: 'none', padding: '12px 28px', borderRadius: '8px', fontWeight: 700, fontSize: '15px', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            {status === 'loading' ? 'Signing in…' : 'Continue'}
          </button>
          {status === 'error' && (
            <p role="alert" style={{ color: '#b91c1c', marginTop: '16px', fontSize: '14px' }}>
              This link has expired or was already used. <Link href="/signin">Get a new sign-in link</Link>
            </p>
          )}
        </div>
      </SiteChrome>
    </>
  )
}
