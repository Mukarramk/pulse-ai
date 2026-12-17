import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'

export default function InterviewsIndex({ interviews }) {
  const featured = interviews[0]
  const archive = interviews.slice(1)

  return (
    <SiteChrome active="/interviews">
      <Head>
        <title>Interviews — PulseAI | Conversations shaping the future of AI</title>
        <meta name="description" content="Long-form conversations with the founders, researchers, engineers and leaders shaping artificial intelligence and the systems around it." />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="The PulseAI Interview" />
        <meta property="og:description" content="Conversations with the people shaping what comes next in AI." />
        <link rel="canonical" href="https://www.pulseaibrief.com/interviews" />
      </Head>

      <section className="page-hero interview-hero">
        <p className="eyebrow">The PulseAI Interview · Ideas in conversation</p>
        <h1 className="page-title">The people building what comes next.</h1>
        <p className="page-lede">A series of thoughtful conversations with the founders, researchers, engineers and decision-makers shaping artificial intelligence — about the work behind the headlines, the choices that matter, and what comes next.</p>
        <div className="interview-hero-rule">
          <span>Original conversations</span><span>Independent perspective</span><span>One question deeper</span>
        </div>
      </section>

      <section className="interview-about" aria-labelledby="interview-about-title">
        <div>
          <p className="eyebrow">Beyond the announcement</p>
          <h2 id="interview-about-title">Not another product launch Q&amp;A.</h2>
        </div>
        <p>We ask how ideas become products, where the hard trade-offs sit, what the evidence says, and what the industry is getting wrong. The aim is to leave readers with a clearer understanding — not a promotional transcript.</p>
      </section>

      {featured ? (
        <section className="interview-featured" aria-label="Latest interview">
          <div className="interview-featured-label">Latest conversation</div>
          <div className="interview-featured-copy">
            <p className="eyebrow">{featured.series || 'The PulseAI Interview'}</p>
            <h2><Link href={`/interviews/${featured.slug}`}>{featured.title}</Link></h2>
            {featured.excerpt ? <p className="page-lede">{featured.excerpt}</p> : null}
            <p className="meta">{featured.interviewee ? `With ${featured.interviewee}` : ''}{featured.role ? ` · ${featured.role}` : ''}{featured.date ? ` · ${formatDate(featured.date)}` : ''}</p>
            <Link href={`/interviews/${featured.slug}`} className="read-more">Read the interview →</Link>
          </div>
        </section>
      ) : (
        <section className="interview-empty">
          <p className="eyebrow">The first conversation</p>
          <h2>Good questions deserve more than quick answers.</h2>
          <p>We are preparing the first PulseAI interviews. This series will feature candid, carefully edited conversations — with clear attribution and enough context to make every answer useful.</p>
          <a className="page-button" href="mailto:editorial@pulseaibrief.com?subject=PulseAI%20interview%20proposal">Suggest an interview</a>
        </section>
      )}

      {archive.length ? (
        <section className="interview-archive" aria-labelledby="interview-archive-title">
          <div className="section-header"><h2 className="section-label" id="interview-archive-title">More conversations</h2><span className="section-meta">{archive.length} interviews</span></div>
          <div className="grid">
            {archive.map(item => (
              <article className="card interview-card" key={item.slug}>
                <p className="eyebrow">{item.series || 'The PulseAI Interview'}</p>
                <h3 className="card-title"><Link href={`/interviews/${item.slug}`}>{item.title}</Link></h3>
                <p className="meta">{item.interviewee || 'PulseAI conversation'}{item.date ? ` · ${formatDate(item.date)}` : ''}</p>
                {item.excerpt ? <p className="summary">{item.excerpt}</p> : null}
                <div className="card-footer"><Link href={`/interviews/${item.slug}`} className="read-more">Read interview →</Link></div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="interview-pitch">
        <div>
          <p className="eyebrow">Have a story worth exploring?</p>
          <h2>Put a better question on the table.</h2>
          <p>Know a researcher, builder or leader with a perspective our readers should hear? Send the editorial team a short note explaining who they are and what makes the conversation timely.</p>
        </div>
        <a className="interview-pitch-link" href="mailto:editorial@pulseaibrief.com?subject=PulseAI%20interview%20suggestion">Contact the interview desk ↗</a>
      </section>
    </SiteChrome>
  )
}

export async function getStaticProps() {
  const interviewsDir = path.join(process.cwd(), 'posts', 'interviews')
  if (!fs.existsSync(interviewsDir)) return { props: { interviews: [] } }
  const filenames = fs.readdirSync(interviewsDir).filter(name => name.endsWith('.md') && name !== 'README.md' && !name.startsWith('_'))
  const interviews = filenames.map(filename => {
    const { data } = matter(fs.readFileSync(path.join(interviewsDir, filename), 'utf8'))
    return { slug: filename.replace(/\.md$/, ''), ...data }
  })
  interviews.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
  return { props: { interviews: JSON.parse(JSON.stringify(interviews)) } }
}
