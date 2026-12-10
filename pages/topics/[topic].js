import Head from 'next/head'
import Link from 'next/link'
import SiteChrome from '../../components/SiteChrome'
import { fetchAllFeeds } from '../../lib/rss'

const topics = {
  models: { title: 'AI Models & Research', category: 'Models', description: 'The systems, research breakthroughs and capabilities shaping what AI can do—from frontier models to open weights, training and evaluation.', context: 'Look beyond model announcements. Compare demonstrated capability, independent evaluation, access, reliability and the trade-offs between performance and cost.' },
  tools: { title: 'AI Tools & Applications', category: 'Tools', description: 'The products, agents, developer platforms and workflows turning AI capabilities into practical tools for people and organisations.', context: 'A product launch is only a starting point. Consider usability, integration, security, reliability and whether a tool meaningfully improves a real workflow.' },
  business: { title: 'AI Business & Economics', category: 'Money', description: 'The commercial forces behind AI: company strategy, investment, pricing, infrastructure costs, competition and the economics of adoption.', context: 'Track who is investing, who is paying, where costs sit and whether the business model can sustain the value being promised.' },
  policy: { title: 'AI Policy, Safety & Society', category: 'Policy', description: 'The laws, governance choices, safety debates and public-interest questions influencing how AI is developed and deployed.', context: 'Separate proposals from enacted rules, stated intentions from enforceable obligations, and evidence-backed risks from speculation.' },
}

function plainText(value) {
  return (value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 190)
}

export default function TopicPage({ topic, articles }) {
  return (
    <SiteChrome active="/topics">
      <Head>
        <title>{topic.title} — PulseAI Topics</title>
        <meta name="description" content={topic.description} />
        <meta property="og:title" content={topic.title} />
        <meta property="og:description" content={topic.description} />
      </Head>
      <section className="page-hero">
        <Link href="/topics" className="back-link">← All topics</Link>
        <p className="eyebrow" style={{ marginTop: '26px' }}>{topic.category} coverage</p>
        <h1 className="page-title">{topic.title}</h1>
        <p className="page-lede">{topic.description}</p>
      </section>
      <section className="topic-context">
        <h2>What to look for</h2>
        <p>{topic.context}</p>
      </section>
      <section className="daily-list-section" aria-labelledby="topic-stories-heading">
        <div className="section-header">
          <h2 className="section-label" id="topic-stories-heading">Latest selected stories</h2>
          <span className="section-meta">{articles.length} stories in the current feed</span>
        </div>
        {articles.length ? (
          <div className="grid">
            {articles.map(article => (
              <article className="card" key={article.id}>
                <div className="category-badge">{topic.category}</div>
                <h3 className="card-title"><a href={article.link} target="_blank" rel="noopener noreferrer">{article.title}</a></h3>
                <p className="meta">{article.source}{article.pubDate ? ` · ${article.pubDate}` : ''}</p>
                {article.snippet ? <div className="feed-excerpt"><span className="feed-excerpt-label">Publisher feed excerpt</span><p className="summary">{article.snippet}</p></div> : null}
                <div className="card-footer"><a className="read-more" href={article.link} target="_blank" rel="noopener noreferrer">Read original source ↗</a></div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-publication">
            <h2>No matching stories in the current feed.</h2>
            <p>There are no selected stories in this topic right now. Check the other topics or return later.</p>
            <Link href="/topics" className="page-button">Explore all topics</Link>
          </div>
        )}
      </section>
    </SiteChrome>
  )
}

export async function getStaticPaths() {
  return { paths: Object.keys(topics).map(slug => ({ params: { topic: slug } })), fallback: false }
}

export async function getStaticProps({ params }) {
  const topic = topics[params.topic]
  if (!topic) return { notFound: true }
  const feed = await fetchAllFeeds().catch(() => [])
  const articles = feed.filter(item => item.category === topic.category).slice(0, 24).map(item => ({
    id: String(item.id),
    title: item.title || 'Untitled story',
    source: item.source || 'Original publisher',
    link: /^https?:\/\//i.test(item.link || '') ? item.link : null,
    pubDate: item.pubDate ? new Date(item.pubDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '',
    snippet: plainText(item.content),
  })).filter(item => item.link)
  return { props: { topic, articles }, revalidate: 1800 }
}
