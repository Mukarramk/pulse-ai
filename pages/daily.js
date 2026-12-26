import Head from 'next/head'
import Link from 'next/link'
import SiteChrome from '../components/SiteChrome'
import { getServerSupabase } from '../lib/supabase'
import { getPremiumSession } from '../lib/session'

export default function DailyPulse({ articles, isPremium }) {
  return (
    <SiteChrome active="/daily">
      <Head>
        <title>Daily Pulse — PulseAI</title>
        <meta name="description" content="Original, curated AI and technology news for busy professionals. Read the full story on PulseAI." />
        <meta property="og:title" content="Daily Pulse — PulseAI" />
        <meta property="og:description" content="Original, curated AI and technology news for busy professionals." />
      </Head>
      <section className="page-hero">
        <h1 className="page-title">The signal in the noise.</h1>
        <p className="page-lede">Selected AI and technology stories, independently summarised by PulseAI so you can understand what happened and why it matters.</p>
        <p className="daily-note">Updated through the day. Read every curated story here on PulseAI.</p>
      </section>
      <p className="daily-hubs">Prefer to follow a subject? <Link href="/topics">Browse the topic hubs</Link> for models, tools, business and policy.</p>
      <section className="daily-list-section" id="latest-selected-stories" aria-labelledby="latest-selected-stories-heading">
        <div className="section-header">
          <h2 className="section-label" id="latest-selected-stories-heading">Latest curated stories</h2>
          <span className="section-meta">{articles.length} stories · Latest stories</span>
        </div>
        {articles.length ? (
          <div className="grid">
            {articles.map(article => (
              <article className="card" key={article.id}>
                {article.imageUrl ? (
                  <div className="card-image-wrapper">
                    <img src={article.imageUrl} alt={article.title} loading="lazy" className="card-image" />
                  </div>
                ) : null}
                <div className="category-badge">{article.category}</div>
                <h3 className="card-title"><Link href={'/article/' + encodeURIComponent(article.id)}>{article.title}</Link></h3>
                <p className="meta">PulseAI News{article.source ? ' · Source: ' + article.source : ''}{article.date ? ' · ' + article.date : ''}</p>
                {article.summary ? <p className="summary">{article.summary}</p> : null}
                <div className="card-footer"><Link className="read-more" href={'/article/' + encodeURIComponent(article.id)}>Read full story on PulseAI →</Link></div>
              </article>
            ))}
          </div>
        ) : (
          <p className="empty-state">The latest curated stories are temporarily unavailable. Please return soon.</p>
        )}
      </section>
    </SiteChrome>
  )
}

export async function getServerSideProps({ req, res }) {
  res.setHeader('Cache-Control', 'private, no-store')
  try {
    const { isPremium } = await getPremiumSession(req)
    const supabase = getServerSupabase()
    let query = supabase.from('pulse_articles')
      .select('article_id, article_title, source, category, take_email, image_url, published_at, generated_at')
      .order('published_at', { ascending: false })
      .limit(24)

    const { data, error } = await query
    if (error) throw error
    const articles = (data || []).map(item => ({
      id: item.article_id,
      title: item.article_title,
      category: item.category || 'AI & Technology',
      source: item.source || '',
      imageUrl: item.image_url || null,
      summary: item.take_email || '',
      date: new Date(item.published_at || item.generated_at).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata'
      }),
    }))
    return { props: { articles, isPremium } }
  } catch (err) {
    console.error('daily archive lookup failed:', err && err.message ? err.message : err)
    return { props: { articles: [], isPremium: false } }
  }
}
