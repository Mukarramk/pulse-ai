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
        <title>AI Accountability &amp; India AI Policy Trackers — PulseAI</title>
        <meta name="description" content="Explore PulseAI's source-led AI accountability and India AI policy trackers. Follow documented incidents, investigations, consultations, proposed rules and official decisions with clear status labels." />
        <meta property="og:title" content="AI Accountability &amp; India AI Policy Trackers — PulseAI" />
        <meta property="og:description" content="Source-led records of AI accountability developments and India's evolving AI policy landscape." />
        <meta name="twitter:title" content="AI Accountability &amp; India AI Policy Trackers — PulseAI" />
        <meta name="twitter:description" content="Source-led records of AI accountability developments and India's evolving AI policy landscape." />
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
        <section className={styles.methodology} aria-labelledby="tracker-principles">
          <p className={styles.kicker}>Editorial standards</p>
          <h2 id="tracker-principles" className={styles.methodTitle}>A public record, not an automated verdict.</h2>
          <p>PulseAI uses automation to discover candidate documents and developments from approved sources. That process helps the editorial desk find material to examine; it does not establish whether a claim is true, decide legal status or publish a record automatically.</p>
          <div className={styles.principleGrid}>
            <div><h3>Primary evidence</h3><p>Public entries link to the underlying authority or document wherever available. Secondary reporting can provide context but does not replace primary evidence.</p></div>
            <div><h3>Clear status</h3><p>Allegations, investigations, consultations, proposals, findings and binding instruments are labelled separately. We do not turn a proposal into a rule or an inquiry into a verdict.</p></div>
            <div><h3>Human review</h3><p>An editor checks the source, dates, wording and procedural stage before a candidate can enter a public tracker. The automation workflow cannot approve or publish records.</p></div>
            <div><h3>Corrections</h3><p>Material changes and corrections should be reflected in an entry's update history. Readers can report a possible error through <a href="/contact">our contact page</a>.</p></div>
          </div>
          <p className={styles.methodNote}>These trackers are selective editorial resources, not exhaustive databases or legal advice. Coverage depends on reliable public documentation and the scope of sources currently monitored.</p>
        </section>
        <div id="tracker-subscribe" className={styles.signupWrap}>
          <SignupBox idPrefix="tracker-hub" heading="Follow the developments that matter" sub="Get PulseAI's daily AI brief, including important tracker developments, policy changes and corrections. Free, with confirmation by email." />
        </div>
      </div>
    </SiteChrome>
  )
}
