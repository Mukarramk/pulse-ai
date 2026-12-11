import Head from 'next/head'
import Link from 'next/link'
import SiteChrome from '../components/SiteChrome'
import PricingPlans from '../components/PricingPlans'

const FAQ = [
  ['What do I get with PulseAI Pro?', 'Every Deep Dive in full, the ad-free daily brief and access to older stories. The free daily brief stays free.'],
  ['How does the free trial work?', 'Your first 30 days are free. You enter your payment details at checkout and are charged for the first time when the trial ends. Cancel before then and you pay nothing.'],
  ['How do I read a Deep Dive after paying?', 'We email you a sign-in link straight after checkout. Open it on your device and Deep Dives unlock. Next time, request a new link from the sign-in page; there is no password to remember.'],
  ['Can I cancel?', 'Yes, at any time. Access continues until the end of the period you have paid for. The refund policy explains the rest.'],
  ['Who takes the payment?', 'Payments are handled by Razorpay. PulseAI never sees or stores your card details.'],
  ['I am outside India. Can I subscribe?', 'Not yet. Pro is available to readers in India for now. Join the free brief and we will tell you when international plans open.'],
]

export default function Pricing() {
  return (
    <SiteChrome active="/pricing">
      <Head>
        <title>PulseAI Pro: plans and pricing</title>
        <meta name="description" content="PulseAI Pro gives you every Deep Dive, the ad-free daily brief and story archive access. 30-day free trial, cancel any time." />
        <meta property="og:title" content="PulseAI Pro: plans and pricing" />
        <meta property="og:description" content="Every Deep Dive, the ad-free daily brief and story archive access. 30-day free trial." />
      </Head>
      <section className="page-hero">
        <h1 className="page-title">PulseAI Pro</h1>
        <p className="page-lede">Read every Deep Dive, skip the noise and keep a searchable memory of what mattered. Start with 30 days free.</p>
      </section>
      <section className="pricing-page-plans" aria-label="Plans">
        <PricingPlans />
      </section>
      <section className="pricing-faq" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="section-label">Questions</h2>
        {FAQ.map(([q, a]) => (
          <details key={q} className="faq-item">
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
        <p className="meta">More detail in the <Link href="/refund" className="read-more">refund policy</Link> and <Link href="/terms" className="read-more">terms</Link>. Questions? <Link href="/contact" className="read-more">Contact us</Link>.</p>
      </section>
    </SiteChrome>
  )
}
