import Head from 'next/head'
import SiteChrome from '../components/SiteChrome'

export default function EditorialPolicy() {
  return (
    <SiteChrome active="/editorial">
      <Head>
        <title>Editorial Policy — PulseAI</title>
        <meta name="description" content="How PulseAI approaches curation, original analysis, attribution, corrections and the use of AI tools." />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">Standards and transparency</p>
        <h1 className="page-title">How we approach our coverage.</h1>
        <p className="page-lede">Readers should be able to distinguish reported source material, PulseAI context and original opinion.</p>
      </section>
      <div className="policy-list">
        <section><h2>1. Curation and attribution</h2><p>Daily Pulse links readers to original publishers. Headlines, publisher names and source links should identify where a story originated. Third-party reporting remains the work and property of its publisher.</p></section>
        <section><h2>2. Context, not a substitute for reporting</h2><p>PulseAI summaries and “why it matters” explanations are intended to help readers understand relevance. Readers should consult the linked source for the full report and its supporting detail.</p></section>
        <section><h2>3. Original work and contributors</h2><p>Monthly Editorial is the Editor-in-Chief’s original perspective. Guest Blog is a separate contributor section. Submitted work may be reviewed for relevance, clarity, originality and factual support before publication.</p></section>
        <section><h2>4. Evidence and uncertainty</h2><p>We aim to distinguish established facts, attributed claims, analysis and opinion. Where evidence is incomplete or a claim is disputed, coverage should make that limitation clear.</p></section>
        <section><h2>5. Corrections</h2><p>If you believe a PulseAI page contains a factual error, contact us with the page URL and the relevant detail. Substantive corrections should be made transparently.</p></section>
        <section><h2>6. Use of AI tools</h2><p>AI tools may assist research, organisation or drafting. Their output should not be treated as verification. Published factual claims require human review and appropriate source checking.</p></section>
      </div>
      <p className="policy-contact">To report an issue or ask about these standards, use our <a href="/contact">contact page</a>.</p>
    </SiteChrome>
  )
}
