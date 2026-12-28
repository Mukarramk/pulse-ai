import Head from 'next/head'
import Link from 'next/link'
import SiteChrome from '../../components/SiteChrome'
import SignupBox from '../../components/SignupBox'
import accountability from '../../data/trackers/accountability.json'
import policy from '../../data/trackers/india-policy.json'
import styles from '../../styles/trackers.module.css'

const canonical = 'https://www.pulseaibrief.com/trackers'

export default function TrackersIndex() {
  return (
    <SiteChrome active="/trackers">
      <Head>
        <title>AI Accountability &amp; India AI Policy Trackers | PulseAI</title>
        <meta name="description" content="Explore PulseAI's AI accountability and India AI policy trackers, with verified developments, official sources and clear regulatory status." />
        <link rel="canonical" href={canonical} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={canonical} />
        <meta property="og:title" content="AI Accountability &amp; India Policy Trackers — PulseAI" />
        <meta property="og:description" content="Source-led records of AI accountability developments and India's evolving AI policy landscape." />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="AI Accountability &amp; India Policy Trackers — PulseAI" />
        <meta name="twitter:description" content="Source-led records of AI accountability developments and India's evolving AI policy landscape." />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({"@context":"https://schema.org","@type":"CollectionPage","name":"AI Accountability & India AI Policy Trackers | PulseAI","description":"Explore PulseAI's AI accountability and India AI policy trackers, with verified developments, official sources and clear regulatory status.","url":"https://www.pulseaibrief.com/trackers","inLanguage":"en-IN","isPartOf":{"@type":"WebSite","name":"PulseAI","url":"https://www.pulseaibrief.com/"},"mainEntity":{"@type":"ItemList","itemListElement":[{"@type":"ListItem","position":1,"name":"AI Accountability Tracker","url":"https://www.pulseaibrief.com/trackers/ai-accountability"},{"@type":"ListItem","position":2,"name":"India AI Policy Tracker","url":"https://www.pulseaibrief.com/trackers/india-ai-policy"}]}}) }} />
      </Head>
      <div className={styles.page}>
        <header className={styles.intro}>
          <p className={styles.kicker}>PulseAI research desk · Living records</p>
          <h1 className={styles.title}>The record behind the headlines.</h1>
          <p className={styles.lede}>Two continuously maintained trackers make consequential AI developments easier to follow: what happened, who is responsible, what stage a decision has reached, and what the primary documents actually say.</p>
          <p className={styles.note}>Every public entry links to a primary source. Proposals, consultations, investigations and enacted rules are labelled distinctly. Research and publication are editorially reviewed; automated intake is currently paused.</p>
          <a className={styles.subscribeCta} href="#tracker-subscribe">Get the PulseAI daily brief ↓</a>
        </header>
        <section className={styles.cards} aria-label="PulseAI trackers">
          <Link href="/trackers/ai-accountability" className={styles.card}>
            <span className={styles.cardLabel}>01 / Accountability</span>
            <h2 className={styles.cardTitle}>AI Accountability Tracker</h2>
            <p className={styles.cardText}>{accountability.description}</p>
            <span className={styles.cardFooter}><span>{accountability.entries.length} verified records</span><span>Explore tracker →</span></span>
          </Link>
          <Link href="/trackers/india-ai-policy" className={styles.card}>
            <span className={styles.cardLabel}>02 / India policy</span>
            <h2 className={styles.cardTitle}>India AI Policy Tracker</h2>
            <p className={styles.cardText}>{policy.description}</p>
            <span className={styles.cardFooter}><span>{policy.entries.length} verified records</span><span>Explore tracker →</span></span>
          </Link>
        </section>
        <section className={styles.hubMethod} aria-labelledby="tracker-editorial-standard">
          <p className={styles.kicker}>Our editorial standard</p>
          <h2 id="tracker-editorial-standard" className={styles.sectionTitle}>Useful context, traceable evidence</h2>
          <p>PulseAI trackers are structured research pages, not automated headline feeds. We assess candidate developments against the underlying document, dates, wording and status before anything is added to the public record. Automated source intake is currently paused.</p>
          <p>Each tracker explains its scope, evidence approach, status labels and correction principles. Coverage is selective rather than exhaustive; where a primary source is unavailable or the procedural position is unclear, we do not present an unverified conclusion as fact.</p>
          <p><Link href="/trackers/ai-accountability">Read the AI accountability methodology</Link> · <Link href="/trackers/india-ai-policy">Read the India AI policy methodology</Link></p>
        </section>
        <div id="tracker-subscribe" className={styles.signupWrap}>
          <SignupBox idPrefix="tracker-hub" heading="Get the PulseAI daily brief" sub="Subscribe to the existing PulseAI daily newsletter. Tracker developments may be covered in the brief; this form does not provide separate instant tracker alerts. Free, with email confirmation." />
        </div>
      </div>
    </SiteChrome>
  )
}
