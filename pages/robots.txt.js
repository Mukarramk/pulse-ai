import { SITE_URL } from '../lib/site'

// Served from code (not a static file) so the sitemap line always follows NEXT_PUBLIC_SITE_URL.
export async function getServerSideProps({ res }) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
  res.write(['User-agent: *', 'Allow: /', 'Disallow: /api/', '', `Sitemap: ${SITE_URL}/sitemap.xml`, ''].join('\n'))
  res.end()
  return { props: {} }
}

export default function Robots() { return null }
