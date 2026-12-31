const RERUN_IMAGE_URL = 'https://www.eu-startups.com/wp-content/uploads/2026/12/rerun-696x410.png.webp'

export async function getServerSideProps() {
  // This diagnostic page must never be exposed on production or local builds.
  if (process.env.VERCEL_ENV !== 'preview') return { notFound: true }
  return { props: { imageUrl: RERUN_IMAGE_URL } }
}

export default function PreviewImageCheck({ imageUrl }) {
  return (
    <main style={{ maxWidth: 920, margin: '48px auto', padding: '0 24px', fontFamily: 'Arial, sans-serif', color: '#17212b' }}>
      <p style={{ fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase', color: '#687582' }}>PulseAI · Preview-only image check</p>
      <h1 style={{ fontSize: 30, lineHeight: 1.2 }}>EU-Startups — Rerun lead image</h1>
      <p style={{ lineHeight: 1.6 }}>This isolated check uses the exact image URL confirmed from the publisher’s article. It does not read or modify the saved article record.</p>
      <div style={{ border: '1px solid #d8dee5', borderRadius: 12, padding: 12, background: '#f7f9fb' }}>
        <img src={imageUrl} alt="Rerun — image displayed in the EU-Startups source article" style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 8 }} />
      </div>
      <p style={{ marginTop: 16, fontSize: 13, overflowWrap: 'anywhere' }}>
        <a href={imageUrl} target="_blank" rel="noreferrer">Open source image</a>
      </p>
      <p style={{ fontSize: 12, color: '#687582' }}>Diagnostic only: the homepage continues to use its stored image_url until that record is separately updated with explicit approval.</p>
    </main>
  )
}
