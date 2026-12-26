import Head from 'next/head'
import SiteChrome from '../../components/SiteChrome'
import SignupBox from '../../components/SignupBox'
import TrackerExplorer from '../../components/TrackerExplorer'
import tracker from '../../data/trackers/india-policy.json'
import styles from '../../styles/trackers.module.css'

export default function IndiaPolicyTracker() {
  return (
    <SiteChrome active="/trackers">
      <Head>
        <title>India AI Policy Tracker: Consultations & Rules — PulseAI</title>
        <meta name="description" content="Track India's AI policy consultations, proposals, guidelines, rules and decisions. PulseAI labels each development by its official source, date and actual procedural or legal status." />
        <meta property="og:type" content="article" />
        <meta property="og:title" content="India AI Policy Tracker — PulseAI" />
        <meta property="og:description" content={tracker.description} />
        <meta name="twitter:title" content="India AI Policy Tracker — PulseAI" />
        <meta name="twitter:description" content={tracker.description} />
      </Head>
      <div className={styles.page}>
        <header className={styles.intro}>
          <p className={styles.kicker}>PulseAI tracker / 02</p>
          <h1 className={styles.title}>India AI Policy Tracker</h1>
          <p className={styles.lede}>{tracker.description}</p>
          <p className={styles.note}>A consultation paper is not a law. A proposal is not an enacted rule. Each entry carries its procedural stage and links to the underlying primary document.</p>
          <a className={styles.subscribeCta} href="#tracker-subscribe">Subscribe to tracker updates ↓</a>
        </header>
        <TrackerExplorer entries={tracker.entries}
          emptyTitle="No verified policy records yet."
          emptyText="New records will appear after the underlying government documents, dates and legal status have been checked." />
        <section className={styles.methodology} aria-labelledby="india-policy-method">
          <p className={styles.kicker}>Scope and methodology</p>
          <h2 id="india-policy-method" className={styles.methodTitle}>Follow the policy process, not just the announcement.</h2>
          <p>This tracker follows public AI-related policy developments issued by Indian public authorities. It is designed to show how a document moves through the policy process and what has—and has not—become binding. It is an editorial research resource, not legal advice or a substitute for the official Gazette or the issuing authority's latest notice.</p>
          <h3>Developments we track</h3>
          <ul>
            <li>Consultation papers and requests for public or stakeholder comments.</li>
            <li>Draft policies, proposed legislation, draft rules and guidelines.</li>
            <li>Final policies, notified rules, regulations, directions and official decisions.</li>
            <li>Material amendments, implementation milestones, extensions and superseding documents.</li>
          </ul>
          <h3>How status labels work</h3>
          <p><strong>Consultation</strong> means an authority is inviting views. <strong>Draft or proposal</strong> means text has been put forward but is not, by that fact alone, in force. <strong>Issued guidance or policy</strong> describes an official publication whose legal effect depends on its authority and wording. <strong>Notified or in force</strong> is used only where the relevant official instrument supports that status. A deadline for comments is not an implementation date.</p>
          <h3>Primary sources and updates</h3>
          <p>Entries prioritise documents published by the responsible ministry, regulator or other competent public authority. We record the issuing body, publication date, stage, relevant deadline, source document and last-verified date. Where a document changes, is withdrawn or is superseded, the entry's update history should explain the change. If legal effect is unclear from the primary material, we say so rather than infer it.</p>
          <p className={styles.methodNote}>The tracker is selective, not an exhaustive legal database. Always consult the linked official document and the latest official notification before making a compliance or legal decision.</p>
        </section>
        <div id="tracker-subscribe" className={styles.signupWrap}>
          <SignupBox idPrefix="india-policy" heading="Stay informed as this tracker changes" sub="Receive PulseAI's daily AI brief and important updates on new records, status changes, policy deadlines and corrections. Free, with confirmation by email." />
        </div>
      </div>
    </SiteChrome>
  )
}
