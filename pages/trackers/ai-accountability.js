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
        <title>AI Accountability Tracker — PulseAI</title>
        <meta name="description" content="A source-led record of material AI incidents, investigations, enforcement actions, settlements and verified corrections." />
        <meta property="og:title" content="AI Accountability Tracker — PulseAI" />
        <meta property="og:description" content={tracker.description} />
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
        <div id="tracker-subscribe" className={styles.signupWrap}>
          <SignupBox idPrefix="accountability" heading="Stay informed as this tracker changes" sub="Receive PulseAI's daily AI brief and important updates on new records, status changes, policy deadlines and corrections. Free, with confirmation by email." />
        </div>
      </div>
    </SiteChrome>
  )
}
