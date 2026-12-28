import Head from 'next/head'
import SiteChrome from '../../components/SiteChrome'
import SignupBox from '../../components/SignupBox'
import TrackerExplorer from '../../components/TrackerExplorer'
import tracker from '../../data/trackers/accountability.json'
import styles from '../../styles/trackers.module.css'

const canonical = 'https://www.pulseaibrief.com/trackers/ai-accountability'

export default function AccountabilityTracker() {
  return (
    <SiteChrome active="/trackers">
      <Head>
        <title>AI Accountability Tracker: Cases &amp; Investigations | PulseAI</title>
        <meta name="description" content="Follow documented AI accountability cases, investigations and regulatory actions. Each record links to primary evidence and states its procedural status." />
        <link rel="canonical" href={canonical} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={canonical} />
        <meta property="og:title" content="AI Accountability Tracker — PulseAI" />
        <meta property="og:description" content={tracker.description} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="AI Accountability Tracker — PulseAI" />
        <meta name="twitter:description" content={tracker.description} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({"@context":"https://schema.org","@type":"CollectionPage","name":"AI Accountability Tracker: Cases & Investigations | PulseAI","description":"Follow documented AI accountability cases, investigations and regulatory actions. Each record links to primary evidence and states its procedural status.","url":"https://www.pulseaibrief.com/trackers/ai-accountability","inLanguage":"en-IN","isPartOf":{"@type":"WebSite","name":"PulseAI","url":"https://www.pulseaibrief.com/"},"breadcrumb":{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://www.pulseaibrief.com/"},{"@type":"ListItem","position":2,"name":"Trackers","item":"https://www.pulseaibrief.com/trackers"},{"@type":"ListItem","position":3,"name":"AI Accountability Tracker","item":"https://www.pulseaibrief.com/trackers/ai-accountability"}]}}) }} />
      </Head>
      <div className={styles.page}>
        <header className={styles.intro}>
          <p className={styles.kicker}>PulseAI tracker / 01</p>
          <h1 className={styles.title}>AI Accountability Tracker</h1>
          <p className={styles.lede}>{tracker.description}</p>
          <p className={styles.note}>We distinguish allegations, investigations, formal findings, settlements and resolved matters. Inclusion is not a finding of wrongdoing.</p>
          <a className={styles.subscribeCta} href="#tracker-subscribe">Get the PulseAI daily brief ↓</a>
        </header>

        <section className={styles.methodology} aria-labelledby="accountability-scope">
          <p className={styles.kicker}>How to read this tracker</p>
          <h2 id="accountability-scope" className={styles.sectionTitle}>A documented record, not a verdict list</h2>
          <p>AI accountability can involve a regulator, court, public authority, company or other organisation. This tracker follows material developments where a primary document or authoritative public record allows readers to understand what has been alleged, examined, decided or changed.</p>
          <div className={styles.methodGrid}>
            <div><h3>What may be included</h3><p>Material incidents and public investigations; formal regulatory or judicial actions; published findings, orders and settlements; and verified corrections or changes to a case's status.</p></div>
            <div><h3>What is not implied</h3><p>An allegation is not proof. An investigation is not a finding. A settlement may not include an admission. A record's presence here does not establish that any person or organisation is liable.</p></div>
            <div><h3>Evidence standard</h3><p>Entries should link to the relevant regulator, court, government body or other primary record. Secondary reporting can help identify a development, but it is not a substitute for checking the underlying document.</p></div>
            <div><h3>Updates and corrections</h3><p>We review material procedural changes and corrections against source documents. Where the public record changes, the entry's status and update history should make that change visible.</p></div>
          </div>
          <h3 className={styles.subheading}>Status definitions</h3>
          <ul className={styles.methodList}>
            <li><strong>Reported / alleged:</strong> a claim has been made but has not been established by a formal finding.</li>
            <li><strong>Under investigation:</strong> an authorised body is examining the matter; no conclusion should be inferred.</li>
            <li><strong>Formal action:</strong> an authority has issued a complaint, notice, charge, order or comparable procedural document.</li>
            <li><strong>Finding / decision:</strong> an authority or court has published a determination. The entry should describe its scope and whether it is final or subject to appeal.</li>
            <li><strong>Settled / resolved:</strong> the matter has reached a documented resolution; the exact terms and any admission or non-admission must be stated accurately.</li>
          </ul>
          <p className={styles.methodNote}>Coverage is selective, not exhaustive. This is an editorial research resource, not legal advice. Dates and status labels reflect the cited record and may change as proceedings develop.</p>
        </section>

        <TrackerExplorer entries={tracker.entries} accountability
          emptyTitle="The first records are being verified."
          emptyText="We are checking primary documents and the procedural status of each candidate before adding it to the public record. Unverified claims will not appear here." />
        <div id="tracker-subscribe" className={styles.signupWrap}>
          <SignupBox idPrefix="accountability" heading="Get the PulseAI daily brief" sub="Subscribe to the existing PulseAI daily newsletter. Tracker developments may be covered in the brief; this form does not provide separate instant tracker alerts. Free, with email confirmation." />
        </div>
      </div>
    </SiteChrome>
  )
}
