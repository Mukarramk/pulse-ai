import '../styles/globals.css'
import Head from 'next/head'
import Script from 'next/script'
import { GoogleAnalytics } from '@next/third-parties/google'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import ConsentBanner from '../components/ConsentBanner'
import { MemberProvider, useMember } from '../components/MemberContext'
import { SITE_URL } from '../lib/site'

const GA_ID = process.env.NEXT_PUBLIC_GA_ID || 'G-58SE3HP4CP'
const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT

// Google's ad script loads only after the visitor accepts cookies, and never for Pro members.
function AdScript() {
  const { ready, isPro } = useMember()
  if (!ready || isPro) return null
  return (
    <Script
      id="pulse-adsense"
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
  )
}

export default function App({ Component, pageProps }) {
  const { metaTags, ...rest } = pageProps
  const router = useRouter()
  const canonical = SITE_URL + (router.asPath.split('?')[0].split('#')[0] || '/')

  // Analytics and third-party ad scripts load only after the visitor accepts. null = not decided yet.
  const [consent, setConsent] = useState(null)
  const [consentReady, setConsentReady] = useState(false)
  useEffect(() => {
    try {
      const saved = localStorage.getItem('pulse_consent')
      if (saved === 'granted' || saved === 'denied') setConsent(saved)
    } catch {}
    setConsentReady(true)
  }, [])
  const chooseConsent = (value) => {
    setConsent(value)
    try { localStorage.setItem('pulse_consent', value) } catch {}
  }

  return (
    <MemberProvider consent={consent}>
      <Head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href={canonical} />
        <meta name="theme-color" content="#2563eb" />
        <meta name="google-site-verification" content="wJGArdQFFxsvl_09GnEoAe-lIy6qLGGIXOgKmbovjYI" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet" />
        <meta property="og:site_name" content="PulseAI" />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="en_IN" />
        <meta property="og:image" content={`${SITE_URL}/og.png`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content={`${SITE_URL}/og.png`} />

        {metaTags && Object.entries(metaTags).map(([property, content]) =>
          content ? <meta key={property} property={property} content={content} /> : null
        )}
      </Head>
      <Component {...rest} />
      {consent === 'granted' && <GoogleAnalytics gaId={GA_ID} />}
      {consent === 'granted' && ADSENSE_CLIENT && <AdScript />}
      {consentReady && consent === null && <ConsentBanner onChoose={chooseConsent} />}
    </MemberProvider>
  )
}
