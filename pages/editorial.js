import Head from 'next/head'
import SiteChrome from '../components/SiteChrome'

export default function Editorial() {
  return (
    <SiteChrome active="/editorial">
      <Head>
        <title>Monthly Editorial — PulseAI</title>
        <meta name="description" content="The monthly PulseAI editorial: an original perspective from the Editor-in-Chief on an important shift in AI and technology." />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">The monthly editorial</p>
        <h1 className="page-title">A point of view beyond the headlines.</h1>
        <p className="page-lede">Once a month, PulseAI’s Editor-in-Chief examines a consequential development, challenges the easy assumptions and considers what it means next.</p>
      </section>
      <section className="editorial-intro">
        <div className="editorial-mark" aria-hidden="true">“</div>
        <div>
          <h2>Independent perspective. Clear reasoning.</h2>
          <p>This is PulseAI’s original monthly editorial—not a news roundup and not a guest-contributor article. Each edition will focus on one subject and make its argument, evidence and uncertainties clear.</p>
          <p className="meta">Monthly publication · Editor-in-Chief</p>
        </div>
      </section>
      <section className="empty-publication">
        <span className="eyebrow">Editorial archive</span>
        <h2>The first monthly editorial is being prepared.</h2>
        <p>There are no published editions in the archive yet. Check back for the first issue.</p>
      </section>
    </SiteChrome>
  )
}
