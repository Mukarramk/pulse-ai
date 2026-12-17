import Head from 'next/head'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import SiteChrome from '../../components/SiteChrome'
import { formatDate } from '../../lib/format'

export default function InterviewsIndex({ interviews }) {
  const featured = interviews[0]
  const archive = interviews.slice(1)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [year, setYear] = useState('all')
  const categories = [...new Set(archive.map(item => item.category).filter(Boolean))].sort()
  const years = [...new Set(archive.map(item => item.date ? String(new Date(item.date).getFullYear()) : '').filter(Boolean))].sort().reverse()
  const filteredArchive = useMemo(() => archive.filter(item => {
    const text = [item.title, item.interviewee, item.role, item.excerpt, item.category].filter(Boolean).join(' ').toLowerCase()
    const itemYear = item.date ? String(new Date(item.date).getFullYear()) : ''
    return (!query || text.includes(query.toLowerCase())) && (category === 'all' || item.category === category) && (year === 'all' || itemYear === year)
  }), [archive, query, category, year])

  return (
    <SiteChrome active="/interviews">
      <Head>
        <title>7 Questions — PulseAI | Conversations with people shaping AI</title>
        <meta name="description" content="Seven thoughtful questions for the founders, researchers, builders and leaders shaping artificial intelligence." />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="7 Questions — PulseAI" />
        <meta property="og:description" content="Seven questions. Distinct perspectives. Conversations shaping what comes next in AI." />
        <link rel="canonical" href="https://www.pulseaibrief.com/interviews" />
      </Head>
      <section className="page-hero interview-hero">
        <p className="eyebrow">A PulseAI original interview series</p>
        <h1 className="page-title">7 Questions.</h1>
        <p className="page-lede">Seven thoughtful questions for the people shaping artificial intelligence — founders, researchers, builders and decision-makers with something meaningful to say about what comes next.</p>
        <div className="interview-hero-rule"><span>Seven questions</span><span>One distinct perspective</span><span>New conversations every month</span></div>
      </section>
      <section className="interview-about" aria-labelledby="interview-about-title">
        <div><p className="eyebrow">The idea</p><h2 id="interview-about-title">Seven questions. Beyond the headlines.</h2></div>
        <p>We go beyond product announcements and familiar talking points to explore the decisions, lessons, disagreements and ambitions shaping AI. Each conversation is edited for clarity, grounded in the guest's experience and published as a full interview.</p>
      </section>
      {featured ? (
        <section className="interview-featured" aria-label="Latest interview">
          <div className="interview-featured-label">Latest interview</div>
          <div className="interview-featured-main">
            {featured.image ? <Link href={`/interviews/${featured.slug}`} className="interview-featured-image-link"><img className="interview-featured-image" src={featured.image} alt={featured.imageAlt || `Portrait of ${featured.interviewee || 'the interview guest'}`} /></Link> : null}
            <div className="interview-featured-copy">
              <p className="eyebrow">{featured.category || 'The PulseAI Interview'}</p>
              <h2><Link href={`/interviews/${featured.slug}`}>{featured.title}</Link></h2>
              {featured.excerpt ? <p className="page-lede">{featured.excerpt}</p> : null}
              <p className="meta">{featured.interviewee ? `With ${featured.interviewee}` : ''}{featured.role ? ` · ${featured.role}` : ''}{featured.date ? ` · ${formatDate(featured.date)}` : ''}</p>
              <Link href={`/interviews/${featured.slug}`} className="read-more">Read the full interview →</Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="interview-empty">
          <p className="eyebrow">The first conversation</p><h2>Seven questions. A fresh perspective.</h2>
          <p>We are preparing the first PulseAI interview. The series will feature candid, carefully edited conversations with people building, researching and applying AI.</p>
          <a className="page-button" href="mailto:editorial@pulseaibrief.com?subject=PulseAI%20interview%20proposal">Suggest an interview</a>
        </section>
      )}
      {archive.length ? (
        <section className="interview-archive" aria-labelledby="interview-archive-title">
          <div className="section-header"><div><p className="eyebrow">Past editions</p><h2 className="section-label" id="interview-archive-title">Interview Archive</h2></div><span className="section-meta">{archive.length} previous {archive.length === 1 ? 'interview' : 'interviews'}</span></div>
          <div className="interview-filters" aria-label="Filter interview archive">
            <label className="interview-search-label">Search archive<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Name, topic or headline" /></label>
            <label>Category<select value={category} onChange={event => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
            <label>Year<select value={year} onChange={event => setYear(event.target.value)}><option value="all">All years</option>{years.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
          </div>
          {filteredArchive.length ? <div className="grid">{filteredArchive.map(item => (
            <article className="card interview-card" key={item.slug}>
              {item.image ? <Link href={`/interviews/${item.slug}`} className="interview-card-image-link"><img className="interview-card-image" src={item.image} alt={item.imageAlt || `Portrait of ${item.interviewee || 'the interview guest'}`} loading="lazy" /></Link> : null}
              <p className="eyebrow">{item.category || 'The PulseAI Interview'}</p>
              <h3 className="card-title"><Link href={`/interviews/${item.slug}`}>{item.title}</Link></h3>
              <p className="meta">{item.interviewee || 'PulseAI conversation'}{item.date ? ` · ${formatDate(item.date)}` : ''}</p>
              {item.excerpt ? <p className="summary">{item.excerpt}</p> : null}
              <div className="card-footer"><Link href={`/interviews/${item.slug}`} className="read-more">Read the full interview →</Link></div>
            </article>
          ))}</div> : <p className="interview-no-results">No interviews match those filters. Try another search or select “All”.</p>}
        </section>
      ) : null}
      <section className="interview-pitch">
        <div><p className="eyebrow">Have a story worth exploring?</p><h2>Suggest someone for 7 Questions.</h2><p>Know a researcher, founder, builder or leader whose perspective deserves a wider audience? Tell our editorial team why they would make a compelling conversation.</p></div>
        <a className="interview-pitch-link" href="mailto:editorial@pulseaibrief.com?subject=PulseAI%207%20Questions%20suggestion">Contact the interview desk ↗</a>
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
  }).filter(item => item.approved === true)
  interviews.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
  return { props: { interviews: JSON.parse(JSON.stringify(interviews)) } }
}
