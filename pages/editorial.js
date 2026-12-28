import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import SiteChrome from '../components/SiteChrome'
import { formatDate } from '../lib/format'

const EDITORIAL_URL = 'https://www.pulseaibrief.com/editorial'

export default function Editorial({ editions }) {
  const featured = editions[0]
  const archive = editions.slice(1)

  return (
    <SiteChrome active="/editorial">
      <Head>
        <title>Editorial Letters on AI & Technology — PulseAI Brief</title>
        <meta name="description" content="Thoughtful monthly editorial letters from PulseAI Brief. Independent perspective, clear reasoning and accountability on the developments shaping AI and technology." />
        <meta name="keywords" content="AI editorial, artificial intelligence analysis, technology editorial, AI news perspective, PulseAI Brief" />
        <link rel="canonical" href={EDITORIAL_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Editorial Letters on AI & Technology — PulseAI Brief" />
        <meta property="og:description" content="Thoughtful monthly editorial letters from PulseAI Brief. Independent perspective, clear reasoning and accountability." />
        <meta property="og:url" content={EDITORIAL_URL} />
      </Head>

      <section className="editorial-masthead">
        <div className="editorial-masthead-top">
          <span>PulseAI Brief</span>
          <span>Monthly editorial · Est. 2026</span>
        </div>
        <div className="editorial-masthead-rule" />
        <p className="editorial-kicker">The editorial letter</p>
        <h1>Beyond the headlines<span>.</span></h1>
        <p className="editorial-deck">Ideas. Perspective. Accountability.</p>
        <p className="editorial-description">A considered monthly perspective on the developments shaping artificial intelligence and technology.</p>
      </section>

      <section className="editorial-principles" aria-label="Our editorial approach">
        <div><span className="editorial-principle-number">01</span><strong>Independent perspective</strong><p>We look beyond the daily headlines.</p></div>
        <div><span className="editorial-principle-number">02</span><strong>Clear reasoning</strong><p>We make evidence and uncertainty visible.</p></div>
        <div><span className="editorial-principle-number">03</span><strong>Editorial accountability</strong><p>We value accuracy, context and correction.</p></div>
      </section>

      {featured ? (
        <section className="editorial-featured" aria-labelledby="latest-editorial-heading">
          <div className="editorial-featured-copy">
            <p className="editorial-kicker">The latest letter · {formatDate(featured.date)}</p>
            <h2 id="latest-editorial-heading"><Link href={`/editorial/${featured.slug}`}>{featured.title}</Link></h2>
            {featured.excerpt ? <p className="editorial-featured-excerpt">{featured.excerpt}</p> : null}
            <p className="editorial-byline">From the Editor-in-Chief · {featured.author || 'PulseAI Brief'}</p>
            <Link href={`/editorial/${featured.slug}`} className="editorial-read-link">Read the letter <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="editorial-featured-index" aria-hidden="true">
            <span>01</span><span>Monthly letter</span><span>December 2026</span>
          </div>
        </section>
      ) : (
        <section className="editorial-featured editorial-featured-empty">
          <div className="editorial-featured-copy">
            <p className="editorial-kicker">The first letter</p>
            <h2>The conversation starts here.</h2>
            <p className="editorial-featured-excerpt">Our first monthly editorial is being prepared. The archive will grow with each published letter.</p>
          </div>
        </section>
      )}

      <section className="editorial-editor-profile" aria-labelledby="editor-in-chief-heading">
        <div className="editorial-portrait-wrap">
          <img src="/vanita-ghumnani-editor-in-chief.webp" alt="Vanita Ghumnani, Editor-in-Chief of PulseAI Brief" width="1080" height="1267" loading="lazy" decoding="async" />
        </div>
        <div className="editorial-editor-copy">
          <p className="editorial-kicker">A note from the editor</p>
          <h2 id="editor-in-chief-heading">Vanita Ghumnani</h2>
          <p className="editorial-editor-role">Editor-in-Chief · PulseAI Brief</p>
          <p>PulseAI’s monthly editorial looks beyond the daily headlines to examine the ideas, implications and questions that matter. Each letter is an invitation to pause, think critically and see the bigger picture.</p>
        </div>
      </section>

      <section className="editorial-archive" aria-labelledby="editorial-archive-heading">
        <div className="editorial-archive-heading">
          <div><p className="editorial-kicker">The collection</p><h2 id="editorial-archive-heading">The editorial archive</h2></div>
          <span>{editions.length} {editions.length === 1 ? 'letter' : 'letters'}</span>
        </div>
        {editions.length ? (
          <div className="editorial-archive-list">
            {editions.map((edition, index) => (
              <article className="editorial-archive-item" key={edition.slug}>
                <span className="editorial-archive-number">{String(editions.length - index).padStart(2, '0')}</span>
                <div className="editorial-archive-content">
                  <p className="editorial-archive-date">{formatDate(edition.date)} · {edition.author || 'PulseAI Brief'}</p>
                  <h3><Link href={`/editorial/${edition.slug}`}>{edition.title}</Link></h3>
                  {edition.excerpt ? <p>{edition.excerpt}</p> : null}
                </div>
                <Link href={`/editorial/${edition.slug}`} className="editorial-archive-arrow" aria-label={`Read ${edition.title}`}>↗</Link>
              </article>
            ))}
          </div>
        ) : (
          <p className="editorial-archive-empty">The first letter will appear here once published.</p>
        )}
      </section>
    </SiteChrome>
  )
}

export async function getStaticProps() {
  const editorialDir = path.join(process.cwd(), 'posts', 'editorials')
  if (!fs.existsSync(editorialDir)) return { props: { editions: [] } }
  const filenames = fs.readdirSync(editorialDir).filter(filename => filename.endsWith('.md'))
  const editions = filenames.map(filename => {
    const { data } = matter(fs.readFileSync(path.join(editorialDir, filename), 'utf8'))
    return { slug: filename.replace(/\.md$/, ''), ...data }
  }).filter(edition => edition.status !== 'draft')
    .sort((a, b) => new Date(b.date) - new Date(a.date))
  return { props: { editions: JSON.parse(JSON.stringify(editions)) } }
}
