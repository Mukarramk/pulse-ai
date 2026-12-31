import { webpCopy } from '../lib/images'
import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import SiteChrome from '../components/SiteChrome'
import { formatDate } from '../lib/format'
import { buildCollectionSchema, serializeJsonLd } from '../lib/collection-schema'

export default function Editorial({ editions }) {
  const collectionSchema = buildCollectionSchema({
    name: 'PulseAI Editorial Letters',
    description: 'Thoughtful monthly editorial letters from PulseAI Brief.',
    path: '/editorial',
    items: editions.map(edition => ({ name: edition.title, url: `https://www.pulseaibrief.com/editorial/${edition.slug}` })),
  })
  const featured = editions[0]
  const archive = editions

  return (
    <SiteChrome active="/editorial">
      <Head>
        <title>Editorial Letters on AI & Technology — PulseAI Brief</title>
        <meta name="description" content="Thoughtful monthly editorial letters from PulseAI Brief. Independent perspective, clear reasoning and accountability on the developments shaping AI and technology." />
        <meta name="keywords" content="AI editorial, artificial intelligence analysis, technology editorial, AI news perspective, PulseAI Brief" />
        <meta property="og:title" content="Editorial Letters on AI & Technology — PulseAI Brief" />
        <meta property="og:description" content="Thoughtful monthly editorial letters from PulseAI Brief. Independent perspective, clear reasoning and accountability." />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }} />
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
            {!featured.letterFormat ? <h2 id="latest-editorial-heading"><Link href={`/editorial/${featured.slug}`}>{featured.title}</Link></h2> : null}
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
          <picture>
            {webpCopy('/vanita-ghumnani-editor-in-chief.jpeg') ? <source srcSet={webpCopy('/vanita-ghumnani-editor-in-chief.jpeg')} type="image/webp" /> : null}
            <img src="/vanita-ghumnani-editor-in-chief.jpeg" alt="Vanita Ghumnani, Editor-in-Chief of PulseAI Brief" width="1080" height="1267" loading="lazy" decoding="async" />
          </picture>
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
        {archive.length ? (
          <div className="editorial-archive-list">
            {Object.entries(archive.reduce((groups, edition) => {
              const date = new Date(edition.date)
              const year = date.getFullYear()
              const month = date.toLocaleString('en', { month: 'long' })
              groups[year] = groups[year] || {}
              groups[year][month] = groups[year][month] || []
              groups[year][month].push(edition)
              return groups
            }, {})).sort(([a], [b]) => Number(b) - Number(a)).map(([year, months]) => (
              <section className="editorial-archive-year" key={year}>
                <h3>{year}</h3>
                {Object.entries(months).sort(([a], [b]) => new Date(`${b} 1, ${year}`) - new Date(`${a} 1, ${year}`)).map(([month, monthEditions]) => (
                  <div className="editorial-archive-month" key={month}>
                    <h4>{month}</h4>
                    {monthEditions.map(edition => (
                      <article className="editorial-archive-item" key={edition.slug}>
                        <div className="editorial-archive-content">
                          <p className="editorial-archive-date">{formatDate(edition.date)} · {edition.author || 'PulseAI Brief'}</p>
                          {!edition.letterFormat ? <h5><Link href={`/editorial/${edition.slug}`}>{edition.title}</Link></h5> : <p className="editorial-archive-letter-label">Monthly letter</p>}
                          {edition.excerpt ? <p>{edition.excerpt}</p> : null}
                        </div>
                        <Link href={`/editorial/${edition.slug}`} className="editorial-archive-arrow" aria-label={`Read ${edition.letterFormat ? "monthly letter" : edition.title}`}>↗</Link>
                      </article>
                    ))}
                  </div>
                ))}
              </section>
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
