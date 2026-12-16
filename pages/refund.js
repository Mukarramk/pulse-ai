import Head from 'next/head'
import SiteChrome from '../components/SiteChrome'
import EmailLink from '../components/EmailLink'

export default function Refund() {
  return (
    <>
      <Head>
        <title>Refund Policy — PulseAI</title>
        <meta name="description" content="PulseAI Pro free-trial, subscription cancellation and refund terms." />
        <meta property="og:title" content="Refund Policy — PulseAI" />
        <meta property="og:description" content="PulseAI Pro free-trial, subscription cancellation and refund terms." />
      </Head>
      <SiteChrome>

        <article className="article-shell">
          <h1 className="article-title">Refund Policy</h1>
          <p className="meta">Last updated: December 10, 2026</p>

          <div className="article-body">
            <h2>1. Free Trial</h2>
            <p>PulseAI Pro includes a 30-day free trial. You will not be charged during the trial. You may cancel any time during the trial without any charge.</p>

            <h2>2. Subscription Refunds</h2>
            <p>Once a paid subscription has been charged (after the trial), refunds are handled as follows:</p>
            <ul>
              <li><strong>Within 7 days of charge</strong> — full refund available on request, if you have not accessed premium content.</li>
              <li><strong>After 7 days</strong> — no refund for the current billing period, but you may cancel to prevent future charges.</li>
              <li><strong>Annual subscriptions</strong> — prorated refund available if cancelled within 30 days of charge.</li>
            </ul>

            <h2>3. How to Request a Refund</h2>
            <p>Email <EmailLink variant="inline" to="support@pulseaibrief.com">support@pulseaibrief.com</EmailLink> with your subscription email and the reason for the request. Refunds are processed within 5–7 business days to your original payment method.</p>

            <h2>4. Cancellations</h2>
            <p>You may cancel your subscription at any time through the cancellation link in your Razorpay subscription emails, or by emailing us. Cancellation stops future billing but does not refund past charges except as described above.</p>

            <h2>5. Exceptions</h2>
            <p>We do not issue refunds for:</p>
            <ul>
              <li>Requests made more than 7 days after charge (except annual plans).</li>
              <li>Accounts terminated for violation of our Terms of Service.</li>
              <li>Requests based on content disagreements (the Service curates third-party news; we do not claim to represent any political or editorial viewpoint).</li>
            </ul>

            <h2>6. Contact</h2>
            <p>For refund questions, contact <EmailLink variant="inline" to="support@pulseaibrief.com">support@pulseaibrief.com</EmailLink>.</p>
          </div>
        </article>
      </SiteChrome>
    </>
  );
}
