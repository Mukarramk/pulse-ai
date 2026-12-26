import Head from 'next/head'
import SiteChrome from '../../components/SiteChrome'
import TrackerExplorer from '../../components/TrackerExplorer'
import tracker from '../../data/trackers/india-policy.json'
import styles from '../../styles/trackers.module.css'

export default function IndiaPolicyTracker() {
  return (
    <SiteChrome active="/trackers">
      <Head>
        <title>India AI Policy Tracker — PulseAI</title>
        <meta name="description" content="Track India's AI policy consultations, proposals, guidelines and rules with clear status, dates and primary sources." />
        <meta property="og:title" content="India AI Policy Tracker — PulseAI" />
        <meta property="og:description" content={tracker.description} />
      </Head>
      <div className={styles.page}>
        <header className={styles.intro}>
          <p className={styles.kicker}>PulseAI tracker / 02</p>
          <h1 className={styles.title}>India AI Policy Tracker</h1>
          <p className={styles.lede}>{tracker.description}</p>
          <p className={styles.note}>A consultation paper is not a law. A proposal is not an enacted rule. Each entry carries its procedural stage and links to the underlying primary document.</p>
        </header>
        <TrackerExplorer entries={tracker.entries}
          emptyTitle="No verified policy records yet."
          emptyText="New records will appear after the underlying government documents, dates and legal status have been checked." />
      </div>
    </SiteChrome>
  )
}
