import Head from 'next/head'
import SiteChrome from '../../components/SiteChrome'
import SignupBox from '../../components/SignupBox'
import TrackerExplorer from '../../components/TrackerExplorer'
import tracker from '../../data/trackers/india-policy.json'
import styles from '../../styles/trackers.module.css'

const canonical = 'https://www.pulseaibrief.com/trackers/india-ai-policy'

export default function IndiaPolicyTracker() {
  return (
    <SiteChrome active="/trackers">
      <Head>
        <title>India AI Policy Tracker: Rules &amp; Updates | PulseAI</title>
        <meta name="description" content="Track India's AI policy consultations, proposals, rules and official decisions. See what is proposed, in force or still under discussion." />
        <link rel="canonical" href={canonical} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={canonical} />
        <meta property="og:title" content="India AI Policy Tracker — PulseAI" />
        <meta property="og:description" content={tracker.description} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="India AI Policy Tracker — PulseAI" />
        <meta name="twitter:description" content={tracker.description} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({"@context":"https://schema.org","@type":"CollectionPage","name":"India AI Policy Tracker: Rules & Updates | PulseAI","description":"Track India's AI policy consultations, proposals, rules and official decisions. See what is proposed, in force or still under discussion.","url":"https://www.pulseaibrief.com/trackers/india-ai-policy","inLanguage":"en-IN","isPartOf":{"@type":"WebSite","name":"PulseAI","url":"https://www.pulseaibrief.com/"},"breadcrumb":{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://www.pulseaibrief.com/"},{"@type":"ListItem","position":2,"name":"Trackers","item":"https://www.pulseaibrief.com/trackers"},{"@type":"ListItem","position":3,"name":"India AI Policy Tracker","item":"https://www.pulseaibrief.com/trackers/india-ai-policy"}]}}) }} />
      </Head>
      <div className={styles.page}>
        <header className={styles.intro}>
          <p className={styles.kicker}>PulseAI tracker / 02</p>
          <h1 className={styles.title}>India AI Policy Tracker</h1>
          <p className={styles.lede}>{tracker.description}</p>
          <p className={styles.note}>A consultation paper is not a law. A proposal is not an enacted rule. Each entry carries its procedural stage and links to the underlying primary document.</p>
          <a className={styles.subscribeCta} href="#tracker-subscribe">Get the PulseAI daily brief ↓</a>
        </header>

        <section className={styles.methodology} aria-labelledby="india-policy-scope">
          <p className={styles.kicker}>Scope and methodology</p>
          <h2 id="india-policy-scope" className={styles.sectionTitle}>Follow the policy process, not just announcements</h2>
          <p>This tracker follows official Indian government and public-authority material relevant to artificial intelligence. It is designed to distinguish an early policy discussion from a formal instrument that creates obligations, and to show when a published proposal changes status.</p>
          <div className={styles.methodGrid}>
            <div><h3>What we monitor</h3><p>Official consultations, draft frameworks, policy papers, published guidelines, rules, notifications, legislation and implementation updates that materially concern AI governance or deployment in India.</p></div>
            <div><h3>Primary-source approach</h3><p>Each entry should link to the issuing ministry, regulator, legislature or other responsible public authority. The source document—not a headline or social post—is the basis for the status description.</p></div>
            <div><h3>Status is explicit</h3><p>We label consultations, proposals, issued guidance, notified rules and measures in force separately. A document's publication date and response deadline are not treated as its commencement date.</p></div>
            <div><h3>Corrections and history</h3><p>Material changes, revised documents, deadline changes and corrections should be recorded in the entry history so readers can follow the policy timeline.</p></div>
          </div>
          <h3 className={styles.subheading}>Policy status definitions</h3>
          <ul className={styles.methodList}>
            <li><strong>Discussion / consultation:</strong> an authority is seeking views; the document is not, by itself, binding law.</li>
            <li><strong>Draft / proposal:</strong> proposed text or a policy option that may change before adoption.</li>
            <li><strong>Issued guidance:</strong> an authority has published guidance; its legal effect depends on the instrument and enabling framework.</li>
            <li><strong>Notified / enacted:</strong> a formal instrument has been issued or passed. The entry must identify commencement, scope and any conditions rather than assume immediate application.</li>
            <li><strong>In force / implemented:</strong> the relevant provisions have commenced or an official implementation step is documented.</li>
          </ul>
          <p className={styles.methodNote}>The tracker is selective and may not capture every central, state or sector-specific development. It is an editorial information resource, not legal advice. Readers should consult the official instrument for the authoritative text and applicability.</p>
        </section>

        <TrackerExplorer entries={tracker.entries}
          emptyTitle="No verified policy records yet."
          emptyText="New records will appear after the underlying government documents, dates and legal status have been checked." />
        <div id="tracker-subscribe" className={styles.signupWrap}>
          <SignupBox idPrefix="india-policy" heading="Get the PulseAI daily brief" sub="Subscribe to the existing PulseAI daily newsletter. Tracker developments may be covered in the brief; this form does not provide separate instant tracker alerts. Free, with email confirmation." />
        </div>
      </div>
    </SiteChrome>
  )
}
