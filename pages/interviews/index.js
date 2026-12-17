import Head from 'next/head'
import Link from 'next/link'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'
import { SITE_URL } from '../../lib/site'
import { listInterviews } from '../../lib/interviews'

const DESCRIPTION = 'Seven Questions: short written interviews with the people building and using AI, in their own words, from PulseAI.'

export default function InterviewsIndex({ interviews }) {
  return (
    <SiteChrome active="/interviews">
      <Head>
        <title>Interviews: Seven Questions — PulseAI</title>
        <meta name="description" content={DESCRIPTION} />
        <meta property="og:title" content="Interviews: Seven Questions — PulseAI" />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:url" content={`${SITE_URL}/interviews`} />
        <link rel="canonical" href={`${SITE_URL}/interviews`} />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">Seven Questions</p>
        <h1 className="page-title">The people behind the technology.</h1>
        <p className="page-lede">Short written interviews with the founders, engineers and operators building and using AI. Every guest answers the same seven questions, in their own words.</p>
      </section>
      <section className="topic-context" aria-label="How interviews work">
        <h2>How Seven Questions works</h2>
        <p>Each guest receives the same seven questions by email and replies in writing. We edit lightly for length and clarity, and nothing is published until the guest has approved the final text. We never trade coverage for advertising, and we disclose any commercial relationship on the page.</p>
      </section>
      {interviews.length ? (
        <section className="daily-list-section" aria-label="PulseAI interviews">
          <div className="grid">
            {interviews.map(item => (
              <article className="card" key={item.slug}>
                <div className="category-badge">Seven Questions</div>
                <h2 className="card-title"><Link href={`/interviews/${item.slug}`}>{item.title}</Link></h2>
                <p className="meta">{item.guest}{item.role ? `, ${item.role}` : ''}{item.company ? `, ${item.company}` : ''} · {formatDate(item.date)}</p>
                {item.excerpt ? <p className="summary">{item.excerpt}</p> : null}
                <div className="card-footer"><Link href={`/interviews/${item.slug}`} className="read-more">Read interview →</Link></div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="empty-publication">
          <span className="eyebrow">The interview desk</span>
          <h2>Our first Seven Questions interview is on its way.</h2>
          <p>We are inviting founders, engineers and operators to answer seven questions about how they use AI and what they have learned. Each interview will appear here as soon as the guest has approved it.</p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link href="/daily" className="page-button">Read Daily Pulse</Link>
            <Link href="/reviews" className="page-button">Explore Reviews</Link>
          </div>
        </section>
      )}
      <section className="contact-panel" aria-label="Be a guest">
        <div>
          <h2>Be our next guest</h2>
          <p>Building or using AI and happy to answer seven questions in writing? Get in touch, or suggest someone whose story our readers should hear.</p>
          <Link href="/contact" className="page-button">Get in touch</Link>
        </div>
        <div className="contact-address">
          <span className="eyebrow">What to expect</span>
          <span className="contact-note">About 15 minutes of writing. We send you the final version to approve before anything is published, and we share a link and image you can post.</span>
        </div>
      </section>
    </SiteChrome>
  )
}

export async function getStaticProps() {
  return { props: { interviews: listInterviews() } }
}
