import Head from 'next/head'
import Link from 'next/link'
import SiteChrome from '../../components/SiteChrome'
import SignupBox from '../../components/SignupBox'
import accountability from '../../data/trackers/accountability.json'
import policy from '../../data/trackers/india-policy.json'
import styles from '../../styles/trackers.module.css'

export default function TrackersIndex() {
  return (
    <SiteChrome active="/trackers">
      <Head>
        <title>AI Accountability & Policy Trackers — PulseAI</title>
        <meta name="description" content="Follow documented AI accountability developments and India's evolving AI policy landscape through source-led PulseAI trackers." />
        <meta property="og:title" content="AI Accountability & Policy Trackers — PulseAI" />
        <meta property="og:description" content="Source-led records of AI accountability developments and India's evolving AI policy landscape." />
      </Head>
      <div className={styles.page}>
        <header className={styles.intro}>
          <p className={styles.kicker}>PulseAI research desk · Living records</p>
          <h1 className={styles.title}>The record behind the headlines.</h1>
          <p className={styles.lede}>Two continuously maintained trackers make consequential AI developments easier to follow: what happened, who is responsible, what stage a decision has reached, and what the primary documents actually say.</p>
          <p className={styles.note}>Every public entry links to a primary source. Proposals, consultations, investigations and enacted rules are labelled distinctly. Discovery is automated; publication remains editorially approved.</p>
          <a className={styles.subscribeCta} href="#tracker-subscribe">Subscribe to tracker updates ↓</a>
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
        <div id="tracker-subscribe" className={styles.signupWrap}>
          <SignupBox idPrefix="tracker-hub" heading="Follow the developments that matter" sub="Get PulseAI's daily AI brief, including important tracker developments, policy changes and corrections. Free, with confirmation by email." />
        </div>
      </div>
    </SiteChrome>
  )
}
