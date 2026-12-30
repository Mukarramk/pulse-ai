import '../styles/globals.css'
import Head from 'next/head'
import Script from 'next/script'
import { GoogleAnalytics } from '@next/third-parties/google'
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import ConsentBanner from '../components/ConsentBanner'
import { MemberProvider } from '../components/MemberContext'
import { SITE_URL } from '../lib/site'

const inter = Inter({ subsets: ['latin'], display: 'swap' })
const jetBrainsMono = JetBrains_Mono({ subsets: ['latin'], display: 'swap', variable: '--font-mono' })
const plusJakarta = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', variable: '--font-display' })
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || 'G-58SE3HP4CP'
const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT

export default function App({ Component, pageProps }) {
  const { metaTags, ...rest } = pageProps
  const router = useRouter()
  const canonicalPath = (router.asPath.split('?')[0].split('#')[0] || '/').replace(/\/+$/, '') || '/'
  const canonical = SITE_URL + canonicalPath
  const isArticlePage = ['/deep-dives/[slug]', '/blog/[slug]', '/editorial/[slug]'].includes(router.pathname)
  const hasPageSpecificSocialImage = ['/deep-dives/[slug]', '/blog/[slug]'].includes(router.pathname)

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
    <div className={`${inter.className} ${jetBrainsMono.variable} ${plusJakarta.variable}`}>
    <MemberProvider consent={consent}>
      <Head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href={canonical} />
        <link rel="alternate" type="application/rss+xml" title="PulseAI" href={`${SITE_URL}/feed.xml`} />
        <meta name="theme-color" content="#2563eb" />
        <meta name="google-site-verification" content="wJGArdQFFxsvl_09GnEoAe-lIy6qLGGIXOgKmbovjYI" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <meta property="og:url" content={canonical} />
        <meta property="og:site_name" content="PulseAI" />
        {!isArticlePage ? <meta property="og:type" content="website" /> : null}
        <meta property="og:locale" content="en_IN" />
        {!hasPageSpecificSocialImage ? <meta property="og:image" content={`${SITE_URL}/og.png`} /> : null}
        {!hasPageSpecificSocialImage ? <meta property="og:image:width" content="1200" /> : null}
        {!hasPageSpecificSocialImage ? <meta property="og:image:height" content="630" /> : null}
        <meta name="twitter:card" content="summary_large_image" />
        {!hasPageSpecificSocialImage ? <meta name="twitter:image" content={`${SITE_URL}/og.png`} /> : null}

        {metaTags && Object.entries(metaTags).map(([property, content]) =>
          content ? <meta key={property} property={property} content={content} /> : null
        )}
      </Head>
      <Component {...rest} />
      {consent === 'granted' && <GoogleAnalytics gaId={GA_ID} />}
      {consentReady && consent === null && <ConsentBanner onChoose={chooseConsent} />}
    </MemberProvider>
    </div>
  )
}
