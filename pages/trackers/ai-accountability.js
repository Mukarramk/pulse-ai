import Head from 'next/head'
import SiteChrome from '../../components/SiteChrome'
import SignupBox from '../../components/SignupBox'
import TrackerExplorer from '../../components/TrackerExplorer'
import tracker from '../../data/trackers/accountability.json'
import styles from '../../styles/trackers.module.css'

export default function AccountabilityTracker() {
  return (
    <SiteChrome active="/trackers">
      <Head>
        <title>AI Accountability Tracker: Incidents & Enforcement — PulseAI</title>
        <meta name="description" content="Follow documented AI incidents, investigations, enforcement actions, settlements and corrections. Each PulseAI record links to primary evidence and states what is—and is not—established." />
        <meta property="og:type" content="article" />
        <meta property="og:title" content="AI Accountability Tracker — PulseAI" />
        <meta property="og:description" content={tracker.description} />
        <meta name="twitter:title" content="AI Accountability Tracker — PulseAI" />
        <meta name="twitter:description" content={tracker.description} />
      </Head>
      <div className={styles.page}>
        <header className={styles.intro}>
          <p className={styles.kicker}>PulseAI tracker / 01</p>
          <h1 className={styles.title}>AI Accountability Tracker</h1>
          <p className={styles.lede}>{tracker.description}</p>
          <p className={styles.note}>We distinguish allegations, investigations, formal findings, settlements and resolved matters. Inclusion is not a finding of wrongdoing.</p>
          <a className={styles.subscribeCta} href="#tracker-subscribe">Subscribe to tracker updates ↓</a>
        </header>
        <TrackerExplorer entries={tracker.entries} accountability
          emptyTitle="The first records are being verified."
          emptyText="We are checking primary documents and the procedural status of each candidate before adding it to the public record. Unverified claims will not appear here." />
        <section className={styles.methodology} aria-labelledby="accountability-method">
          <p className={styles.kicker}>How to read this tracker</p>
          <h2 id="accountability-method" className={styles.methodTitle}>Evidence before conclusions.</h2>
          <p>This tracker follows material AI-related matters where a public record can be checked: regulator or court actions, official investigations, documented incidents, settlements and material corrections. It is not a ranking of companies, a complete register of every AI harm, or a legal assessment.</p>
          <h3>What qualifies for inclusion</h3>
          <ul>
            <li>A matter has a traceable primary document or an official statement from a competent authority.</li>
            <li>The connection to an AI system or AI-enabled process is material to the matter, rather than incidental.</li>
            <li>The public record supports a clear description of the event and its current procedural stage.</li>
          </ul>
          <h3>Status is not a verdict</h3>
          <p>An allegation records a claim; an investigation means a matter is being examined; an enforcement action records an authority's formal step; a finding records a determination by the relevant body; and a settlement records an agreement. These stages are not interchangeable. A settlement is not automatically an admission of liability, and an investigation is not proof of wrongdoing.</p>
          <h3>Verification and corrections</h3>
          <p>Each entry should identify the responsible authority, relevant dates, primary source, current status and date last checked. Material changes are added to the record's update history. If a source is unavailable, a status cannot be confirmed or a claim cannot be supported, the item is held back or clearly qualified. Readers can flag a possible error through <a href="/contact">PulseAI's contact page</a>.</p>
          <p className={styles.methodNote}>Coverage is selective and limited by the availability of reliable public documentation. Absence from this tracker does not mean that no incident or investigation exists.</p>
        </section>
        <div id="tracker-subscribe" className={styles.signupWrap}>
          <SignupBox idPrefix="accountability" heading="Stay informed as this tracker changes" sub="Receive PulseAI's daily AI brief and important updates on new records, status changes, policy deadlines and corrections. Free, with confirmation by email." />
        </div>
      </div>
    </SiteChrome>
  )
}
