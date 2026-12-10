import Head from 'next/head'
import SiteChrome from '../components/SiteChrome'

export default function About() {
  return (
    <SiteChrome active="/about">
      <Head>
        <title>About PulseAI</title>
        <meta name="description" content="Learn what PulseAI covers and how its daily AI and technology briefing is organised." />
        <meta property="og:title" content="About PulseAI" />
        <meta property="og:description" content="Learn what PulseAI covers and how its daily AI and technology briefing is organised." />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">About PulseAI</p>
        <h1 className="page-title">A clearer view of what matters in AI.</h1>
        <p className="page-lede">PulseAI helps busy professionals follow important developments across artificial intelligence and technology without having to follow every headline.</p>
      </section>
      <section className="page-section">
        <div className="page-copy">
          <h2>What you’ll find here</h2>
          <p><strong>Daily Pulse</strong> brings together selected stories and concise context about why they matter.</p>
          <p><strong>Deep Dives</strong> explores important developments in greater depth for readers who want more than a headline.</p>
          <p><strong>Monthly Editorial</strong> is the Editor-in-Chief’s original perspective on a significant issue or shift.</p>
          <p><strong>Guest Blog</strong> is a separate space for articles contributed by external writers.</p>
        </div>
        <aside className="page-aside">
          <h2>Our aim</h2>
          <p>Make the fast-moving world of AI and technology easier to understand, question and apply.</p>
          <p>PulseAI is built in India and intended for readers worldwide.</p>
        </aside>
      </section>
      <section className="about-pathways" aria-labelledby="about-pathways-heading">
        <div className="section-header">
          <h2 className="section-label" id="about-pathways-heading">Explore PulseAI</h2>
          <span className="section-meta">Choose how you want to read</span>
        </div>
        <div className="about-pathway-grid">
          <a className="about-pathway" href="/daily"><span className="eyebrow">Every day</span><strong>Daily Pulse</strong><span>Selected stories and concise context.</span></a>
          <a className="about-pathway" href="/editorial"><span className="eyebrow">Every month</span><strong>Editor’s Editorial</strong><span>An original perspective on a consequential issue.</span></a>
          <a className="about-pathway" href="/deep-dives"><span className="eyebrow">In depth</span><strong>Deep Dives</strong><span>Long-form analysis for curious professionals.</span></a>
          <a className="about-pathway" href="/blog"><span className="eyebrow">Community voices</span><strong>Guest Blog</strong><span>Perspectives from outside contributors.</span></a>
        </div>
      </section>
      <section className="page-cta">
        <h2>Have a question, correction or story suggestion?</h2>
        <p>We welcome thoughtful feedback from readers.</p>
        <a className="page-button" href="/contact">Contact PulseAI</a>
      </section>
    </SiteChrome>
  )
}
