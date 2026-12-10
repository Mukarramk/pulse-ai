import Head from 'next/head'
import Link from 'next/link'
import SiteChrome from '../components/SiteChrome'

export default function Unsubscribed() {
  return (
    <>
      <Head><title>Unsubscribed — PulseAI</title><meta name="robots" content="noindex, nofollow" /></Head>
      <SiteChrome>
        <div className="article-shell" style={{ textAlign: 'center', padding: '64px 32px' }}>
          <h1 className="article-title">You've been unsubscribed</h1>
          <p style={{ fontSize: '16px', color: 'var(--muted)', margin: '16px 0 32px' }}>
            You won't receive any more PulseAI emails.
          </p>
          <Link
            href="/"
            style={{ display: 'inline-block', background: '#2563eb', color: 'white', padding: '12px 28px', borderRadius: '8px', fontWeight: 700, textDecoration: 'none' }}>
            
              Back to PulseAI →
            
          </Link>
        </div>
      </SiteChrome>
    </>
  );
}
