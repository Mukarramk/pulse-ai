import '../styles/globals.css'
import Head from 'next/head'
import { GoogleAnalytics } from '@next/third-parties/google'
import { SITE_URL } from '../lib/site'

const GA_ID = process.env.NEXT_PUBLIC_GA_ID || 'G-58SE3HP4CP'

export default function App({ Component, pageProps }) {
  const { metaTags, ...rest } = pageProps

  return (
    <>
      <Head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#2563eb" />
        <meta name="google-site-verification" content="wJGArdQFFxsvl_09GnEoAe-lIy6qLGGIXOgKmbovjYI" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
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
      <GoogleAnalytics gaId={GA_ID} />
    </>
  )
}
