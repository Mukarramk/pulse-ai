import { storyParagraphs } from '../../lib/format'
import Head from 'next/head'
import Link from 'next/link'
import SiteChrome from '../../components/SiteChrome'
import { RelatedReads } from '../../components/ShareAndRelated'
import { getTopicPieces } from '../../lib/related'
import { getServerSupabase } from '../../lib/supabase'
import { getPremiumSession } from '../../lib/session'
import { buildCollectionSchema, serializeJsonLd } from '../../lib/collection-schema'

const topics = {
  models: { slug: 'models', title: 'AI Models & Research', category: 'Models', description: 'The systems, research breakthroughs and capabilities shaping what AI can do—from frontier models to open weights, training and evaluation.', context: 'Look beyond model announcements. Compare demonstrated capability, independent evaluation, access, reliability and the trade-offs between performance and cost.' },
  tools: { slug: 'tools', title: 'AI Tools & Applications', category: 'Tools', description: 'The products, agents, developer platforms and workflows turning AI capabilities into practical tools for people and organisations.', context: 'A product launch is only a starting point. Consider usability, integration, security, reliability and whether a tool meaningfully improves a real workflow.' },
  business: { slug: 'business', title: 'AI Business & Economics', category: 'Money', description: 'The commercial forces behind AI: company strategy, investment, pricing, infrastructure costs, competition and the economics of adoption.', context: 'Track who is investing, who is paying, where costs sit and whether the business model can sustain the value being promised.' },
  policy: { slug: 'policy', title: 'AI Policy, Safety & Society', category: 'Policy', description: 'The laws, governance choices, safety debates and public-interest questions influencing how AI is developed and deployed.', context: 'Separate proposals from enacted rules, stated intentions from enforceable obligations, and evidence-backed risks from speculation.' },
}

export default function TopicPage({ topic, articles, isPremium, pieces }) {
  const collectionSchema = buildCollectionSchema({
    name: topic.title,
    description: topic.description,
    path: `/topics/${topic.slug}`,
    items: articles.map(article => ({ name: article.title, url: `https://www.pulseaibrief.com/article/${encodeURIComponent(article.id)}` })),
  })
  return (
    <SiteChrome active="/topics">
      <Head>
        <title>{`${topic.title} — PulseAI Topics`}</title>
        <meta name="description" content={topic.description} />
        <meta property="og:title" content={topic.title} />
        <meta property="og:description" content={topic.description} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionSchema) }} />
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
      <RelatedReads items={pieces} title="PulseAI analysis on this topic" />
      <section className="daily-list-section" aria-labelledby="topic-stories-heading">
        <div className="section-header">
          <h2 className="section-label" id="topic-stories-heading">Latest curated news</h2>
          <span className="section-meta">{articles.length} stories · Latest stories</span>
        </div>
        {articles.length ? (
          <div className="grid">
            {articles.map(article => (
              <article className="card" key={article.id}>
                <div className="category-badge">{topic.category}</div>
                <h3 className="card-title"><Link href={'/article/' + encodeURIComponent(article.id)}>{article.title}</Link></h3>
                <p className="meta">PulseAI News{article.source ? ' · Source: ' + article.source : ''}{article.date ? ' · ' + article.date : ''}</p>
                {article.summary ? <p className="summary">{article.summary}</p> : null}
                <div className="card-footer"><Link className="read-more" href={'/article/' + encodeURIComponent(article.id)}>Read full story on PulseAI →</Link></div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-publication">
            <h2>No curated stories in this topic just yet.</h2>
            <p>New stories appear here after editorial generation and review. Please check back soon.</p>
            <Link href="/topics" className="page-button">Explore all topics</Link>
          </div>
        )}
      </section>
    </SiteChrome>
  )
}

export async function getServerSideProps({ params, req, res }) {
  res.setHeader('Cache-Control', 'private, no-store')
  const topic = topics[params.topic]
  if (!topic) return { notFound: true }

  const pieces = getTopicPieces(params.topic)

  try {
    const { isPremium } = await getPremiumSession(req)
    const supabase = getServerSupabase()
    let query = supabase.from('pulse_articles')
      .select('article_id, article_title, source, category, take_email, published_at, generated_at')
      .eq('category', topic.category)
      .order('published_at', { ascending: false })
      .limit(24)

    const { data, error } = await query
    if (error) throw error
    const articles = (data || []).map(item => ({
      id: item.article_id,
      title: item.article_title,
      source: item.source || '',
      summary: storyParagraphs(item.take_email).join(' '),
      date: new Date(item.published_at || item.generated_at).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata'
      }),
    }))
    return { props: { topic, articles, isPremium, pieces } }
  } catch (err) {
    console.error('topic archive lookup failed:', err && err.message ? err.message : err)
    return { props: { topic, articles: [], isPremium: false, pieces } }
  }
}
