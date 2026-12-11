import Head from 'next/head'
import Link from 'next/link'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import SiteChrome from '../components/SiteChrome'
import { formatDate } from '../lib/format'

export default function Editorial({ editions }) {
  return (
    <SiteChrome active="/editorial">
      <Head>
        <title>Monthly Editorial — PulseAI</title>
        <meta name="description" content="The monthly PulseAI editorial: an original perspective from the Editor-in-Chief on an important shift in AI and technology." />
        <meta property="og:title" content="Monthly Editorial — PulseAI" />
        <meta property="og:description" content="The monthly PulseAI editorial: an original perspective from the Editor-in-Chief on an important shift in AI and technology." />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">The monthly editorial</p>
        <h1 className="page-title">A point of view beyond the headlines.</h1>
        <p className="page-lede">Once a month, PulseAI’s Editor-in-Chief examines a consequential development, challenges easy assumptions and considers what it means next.</p>
      </section>
      <section className="editorial-intro">
        <div className="editorial-mark" aria-hidden="true">“</div>
        <div>
          <h2>Independent perspective. Clear reasoning.</h2>
          <p>This is PulseAI’s original monthly editorial—not a news roundup and not a guest-contributor article. Each edition focuses on one subject and makes its argument, evidence and uncertainties clear.</p>
          <p className="meta">Monthly publication · Editor-in-Chief</p>
        </div>
      </section>
      <section className="daily-feature" aria-labelledby="editor-in-chief-heading">
        <img
          src="/vanita-ghumnani-editor-in-chief.webp"
          alt="Portrait of Vanita Ghumnani, Editor-in-Chief of PulseAI"
          width="240"
          height="320"
          loading="eager"
          decoding="async"
          style={{ width: 'min(240px, 100%)', height: '320px', objectFit: 'cover', objectPosition: 'center 25%', borderRadius: '12px', flexShrink: 0 }}
        />
        <div>
          <p className="eyebrow">Meet the Editor-in-Chief</p>
          <h2 id="editor-in-chief-heading">Vanita Ghumnani</h2>
          <p className="meta">Editor-in-Chief, PulseAI</p>
          <p>Vanita leads PulseAI’s monthly editorial perspective, bringing a considered voice to the developments shaping artificial intelligence and technology. Her editorials look beyond the daily headlines to examine the ideas, implications and questions that matter.</p>
        </div>
      </section>
      <section className="daily-list-section" style={{ marginTop: '42px' }} aria-labelledby="editorial-archive-heading">
        <div className="section-header">
          <h2 className="section-label" id="editorial-archive-heading">Editorial archive</h2>
          <span className="section-meta">{editions.length} {editions.length === 1 ? 'edition' : 'editions'}</span>
        </div>
        {editions.length ? (
          <div className="grid">
            {editions.map(edition => (
              <article className="card" key={edition.slug}>
                <div className="category-badge">Editor’s Editorial</div>
                <h3 className="card-title"><Link href={`/editorial/${edition.slug}`}>{edition.title}</Link></h3>
                <p className="meta">{formatDate(edition.date)}{edition.author ? ` · By ${edition.author}` : ''}</p>
                {edition.excerpt ? <p className="summary">{edition.excerpt}</p> : null}
                <div className="card-footer"><Link href={`/editorial/${edition.slug}`} className="read-more">Read the editorial →</Link></div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-publication">
            <h2>The first monthly editorial is being prepared.</h2>
            <p>There are no published editions yet. The archive will list each monthly perspective here as it is published.</p>
          </div>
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
  }).sort((a, b) => new Date(b.date) - new Date(a.date))
  return { props: { editions: JSON.parse(JSON.stringify(editions)) } }
}
