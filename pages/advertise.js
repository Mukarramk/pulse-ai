import Head from 'next/head'
import SiteChrome from '../components/SiteChrome'
import { CONTACT_EMAIL } from '../lib/site'
import audience from '../data/audience.json'

const PLACEMENTS = [
  { title: 'Header sponsor', text: 'One sponsor at a time, shown under the PulseAI masthead on the homepage. The most visible placement on the site.' },
  { title: 'Newsletter sponsor', text: 'One sponsor per daily issue, placed above the stories. Readers get it in their inbox every morning.' },
  { title: 'In-feed and in-article', text: 'A labelled placement between stories on the homepage and after the story on article pages. Available on request.' },
]

function stat(value, label) {
  return value == null ? null : <div className="advertise-stat" key={label}><strong>{value}</strong><span>{label}</span></div>
}

export default function Advertise() {
  const stats = [
    stat(audience.subscribers != null ? Number(audience.subscribers).toLocaleString('en-IN') : null, 'newsletter subscribers'),
    stat(audience.openRatePercent != null ? `${audience.openRatePercent}%` : null, 'average open rate'),
    stat(audience.monthlyVisitors != null ? Number(audience.monthlyVisitors).toLocaleString('en-IN') : null, 'monthly site visitors'),
  ].filter(Boolean)
  const subject = encodeURIComponent('Sponsoring PulseAI')
  const body = encodeURIComponent('Hello PulseAI,\n\nI would like to know more about sponsoring PulseAI.\n\nCompany:\nWebsite:\nWhat we would like to promote:\nPreferred dates:\n')

  return (
    <SiteChrome active="/advertise">
      <Head>
        <title>Advertise with PulseAI</title>
        <meta name="description" content="Reach engineers, product leaders and founders who read PulseAI every morning. Sponsor placements on the site and in the daily newsletter." />
        <meta property="og:title" content="Advertise with PulseAI" />
        <meta property="og:description" content="Sponsor placements on the PulseAI site and in the daily newsletter." />
      </Head>

      <section className="page-hero">
        <p className="eyebrow">Advertise</p>
        <h1 className="page-title">Reach the people who build with AI.</h1>
        <p className="page-lede">PulseAI is a daily AI briefing for engineers, product managers and founders. We offer a small number of clearly labelled sponsor placements, one sponsor per placement at a time.</p>
      </section>

      <section className="advertise-section">
        <h2>Our audience</h2>
        {stats.length ? (
          <>
            <div className="advertise-stats">{stats}</div>
            {audience.asOf && <p className="meta">Figures as of {audience.asOf}.</p>}
          </>
        ) : (
          <p>We publish audience figures here once we have a full month of data. Email us for the latest numbers before you decide.</p>
        )}
      </section>

      <section className="advertise-section">
        <h2>Placements</h2>
        <div className="advertise-placements">
          {PLACEMENTS.map(p => (
            <div className="advertise-placement" key={p.title}>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </div>
          ))}
        </div>
        <p className="meta" style={{ marginTop: '14px' }}>We are offering introductory terms to our first sponsors. Ask us for details.</p>
      </section>

      <section className="advertise-section">
        <h2>How we work with sponsors</h2>
        <ul>
          <li>Every sponsored placement is labelled &ldquo;Sponsored&rdquo;.</li>
          <li>Sponsors never write, review or approve our stories. See our <a href="/editorial-policy">editorial policy</a>.</li>
          <li>PulseAI Pro members do not see sponsor placements on the site or in the newsletter.</li>
          <li>You get a monthly report with views and clicks, and your link carries tracking tags for your own analytics.</li>
        </ul>
      </section>

      <section className="contact-panel">
        <div>
          <h2>Talk to us</h2>
          <p>Tell us what you want to promote and when. We reply with availability and terms.</p>
          <a className="page-button" href={`mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`}>Email us about sponsoring</a>
        </div>
        <div className="contact-address">
          <span className="eyebrow">Email</span>
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </div>
      </section>
    </SiteChrome>
  )
}
