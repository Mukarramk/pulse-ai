import Head from 'next/head'
import Link from 'next/link'
import SiteChrome from '../components/SiteChrome'
import { fetchAllFeeds } from '../lib/rss'

export default function DailyPulse({ articles }) {
  return (
    <SiteChrome active="/daily">
      <Head>
        <title>Daily Pulse — PulseAI</title>
        <meta name="description" content="A concise, curated view of important AI and technology stories for busy professionals." />
        <meta property="og:title" content="Daily Pulse — PulseAI" />
        <meta property="og:description" content="A concise, curated view of important AI and technology stories for busy professionals." />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">The daily briefing</p>
        <h1 className="page-title">The signal in the noise.</h1>
        <p className="page-lede">Selected AI and technology stories, with concise context to help you decide what deserves your attention.</p>
        <p className="daily-note">This page shows the current feed. A permanent dated edition archive will be introduced separately; older feed items are not represented as a complete archive.</p>
      </section>
      <section className="daily-feature">
        <div><span className="eyebrow">A focused daily read</span><h2>Start with the stories. Follow the subject that matters.</h2><p>These links take you to original publishers. For a subject-led view, explore our topic hubs across models, tools, business and policy.</p></div>
        <Link className="page-button" href="/topics">Explore topic hubs</Link>
      </section>
      <section className="daily-list-section" id="latest-selected-stories" aria-labelledby="latest-selected-stories-heading">
        <div className="section-header"><h2 className="section-label" id="latest-selected-stories-heading">Latest selected stories</h2><span className="section-meta">{articles.length} stories</span></div>
        {articles.length ? <div className="grid">{articles.map(article => (
          <article className="card" key={article.id}>
            <div className="category-badge">{article.category}</div>
            <h3 className="card-title"><a href={article.link} target="_blank" rel="noopener noreferrer">{article.title}</a></h3>
            <p className="meta">{article.source}{article.pubDate ? ` · ${article.pubDate}` : ''}</p>
            {article.snippet ? <div className="feed-excerpt"><span className="feed-excerpt-label">Publisher feed excerpt</span><p className="summary">{article.snippet}</p></div> : null}
            <div className="card-footer"><a className="read-more" href={article.link} target="_blank" rel="noopener noreferrer">Read original source ↗</a></div>
          </article>
        ))}</div> : <p className="empty-state">The latest stories are temporarily unavailable. Please return to the homepage and try again.</p>}
      </section>
    </SiteChrome>
  )
}

function toPlainText(value) {
  return (value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 190)
}

export async function getStaticProps() {
  const feed = await fetchAllFeeds().catch(() => [])
  const articles = feed.slice(0, 24).map(article => ({
    id: String(article.id),
    title: article.title || 'Untitled story',
    category: article.category || 'AI & Technology',
    source: article.source || 'Original publisher',
    link: /^https?:\/\//i.test(article.link || '') ? article.link : null,
    pubDate: article.pubDate ? new Date(article.pubDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '',
    snippet: toPlainText(article.content),
  })).filter(article => article.link)
  return { props: { articles }, revalidate: 1800 }
}
