// Serves /ads.txt only once NEXT_PUBLIC_ADSENSE_CLIENT is set (ca-pub-123 becomes pub-123).
// Until then it is a 404, so we never publish a placeholder or invalid publisher id.
export async function getServerSideProps({ res }) {
  const client = String(process.env.NEXT_PUBLIC_ADSENSE_CLIENT || '')
  const m = client.match(/^ca-(pub-\d{8,20})$/)
  if (!m) return { notFound: true }
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=3600')
  res.write(`google.com, ${m[1]}, DIRECT, f08c47fec0942fa0\n`)
  res.end()
  return { props: {} }
}

export default function AdsTxt() {
  return null
}
