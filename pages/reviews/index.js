import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'

export default function ReviewsIndex({ reviews }) {
  return (
    <SiteChrome active="/reviews">
      <Head>
        <title>Reviews — PulseAI</title>
        <meta name="description" content="Independent, evidence-led reviews of AI tools, models, software and emerging technology from PulseAI." />
        <meta property="og:title" content="Reviews — PulseAI" />
        <meta property="og:description" content="Independent, evidence-led reviews of AI tools, models, software and emerging technology from PulseAI." />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">Tested where possible. Research-led where not.</p>
        <h1 className="page-title">Technology, put to the test.</h1>
        <p className="page-lede">Clear-eyed reviews of AI tools, models, software and emerging technology. We examine what a product does well, where it falls short, what it costs and who is most likely to benefit.</p>
      </section>
      <section className="topic-context" aria-label="Our review standards">
        <h2>How PulseAI reviews work</h2>
        <p>We distinguish hands-on testing from research-based evaluation, explain the basis for our conclusions, consider strengths and limitations, and disclose material commercial relationships. We do not invent testing results or accept payment for a favourable verdict.</p>
      </section>
      {reviews.length ? (
        <section className="daily-list-section" aria-label="PulseAI reviews">
          <div className="grid">
            {reviews.map(review => (
              <article className="card" key={review.slug}>
                <div className="category-badge">{review.productType || 'Technology review'}</div>
                <h2 className="card-title"><Link href={`/reviews/${review.slug}`}>{review.title}</Link></h2>
                <p className="meta">{formatDate(review.date)}{review.author ? ` · By ${review.author}` : ''}</p>
                {review.excerpt ? <p className="summary">{review.excerpt}</p> : null}
                <div className="card-footer"><Link href={`/reviews/${review.slug}`} className="read-more">Read review →</Link></div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="empty-publication">
          <span className="eyebrow">The review desk</span>
          <h2>Our first independent reviews are in preparation.</h2>
          <p>We are building a considered review library covering AI tools, models, software and useful technology. Each review will explain what was assessed and clearly distinguish hands-on testing from research.</p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link href="/daily" className="page-button">Read Daily Pulse</Link>
            <Link href="/deep-dives" className="page-button">Explore Deep Dives</Link>
          </div>
        </section>
      )}
    </SiteChrome>
  )
}

export async function getStaticProps() {
  const reviewsDir = path.join(process.cwd(), 'posts', 'reviews')
  if (!fs.existsSync(reviewsDir)) return { props: { reviews: [] } }
  const filenames = fs.readdirSync(reviewsDir).filter(filename => filename.endsWith('.md') && filename !== 'README.md')
  const reviews = filenames.map(filename => {
    const filePath = path.join(reviewsDir, filename)
    const { data } = matter(fs.readFileSync(filePath, 'utf8'))
    return { slug: filename.replace('.md', ''), ...data }
  })
  reviews.sort((a, b) => new Date(b.date) - new Date(a.date))
  return { props: { reviews: JSON.parse(JSON.stringify(reviews)) } }
}
