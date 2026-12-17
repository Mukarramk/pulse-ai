import Head from 'next/head'
import SiteChrome from '../components/SiteChrome'
import EmailLink from '../components/EmailLink'

const ADS_ON = !!process.env.NEXT_PUBLIC_ADSENSE_CLIENT

export default function Privacy() {
  return (
    <>
      <Head>
        <title>Privacy Policy — PulseAI</title>
        <meta name="description" content="How PulseAI collects, uses, stores and protects subscriber and reader information." />
        <meta property="og:title" content="Privacy Policy — PulseAI" />
        <meta property="og:description" content="How PulseAI collects, uses, stores and protects subscriber and reader information." />
      </Head>
      <SiteChrome>

        <article className="article-shell">
          <h1 className="article-title">Privacy Policy</h1>
          <p className="meta">Last updated: December 10, 2026</p>

          <div className="article-body">
            <h2>1. What We Collect</h2>
            <p>We collect the following information when you use PulseAI:</p>
            <ul>
              <li><strong>Email address</strong> — when you subscribe to our newsletter.</li>
              <li><strong>Payment information</strong> — handled entirely by Razorpay. We do not store card numbers.</li>
              <li><strong>Approximate location</strong> — the city and time shown in the page header come from your IP address, looked up by our hosting provider when you load the page. We do not store it.</li>
              <li><strong>Usage data</strong> — via Google Analytics (page views, referrers, device type). This data is anonymized.</li>
            </ul>

            <h2>2. How We Use Your Information</h2>
            <ul>
              <li>To send you the daily PulseAI newsletter.</li>
              <li>To manage your premium subscription.</li>
              <li>To improve the Service based on aggregate usage patterns.</li>
            </ul>

            <h2>3. How We Store Your Data</h2>
            <p>Your email is stored securely in Supabase (a PostgreSQL database hosted on AWS). Payment data is stored by Razorpay, which is PCI-DSS compliant.</p>

            <h2>4. Sharing Your Information</h2>
            <p>We do not sell your data. We share it only with:</p>
            <ul>
              <li><strong>Razorpay</strong> — to process payments.</li>
              <li><strong>Resend</strong> — to send emails.</li>
              <li><strong>Google Analytics</strong> — for anonymized usage metrics.</li>
              {ADS_ON && <li><strong>Google AdSense</strong> — to show advertising on the free site. Pro members' newsletters carry no ads.</li>}
            </ul>

            <h2>5. Your Rights</h2>
            <p>You may request deletion of your data at any time by emailing <EmailLink variant="inline" to="support@pulseaibrief.com">support@pulseaibrief.com</EmailLink>. You can also unsubscribe from the newsletter using the link at the bottom of every email.</p>

            <h2>6. Cookies</h2>
            {ADS_ON
              ? <p>We use cookies through Google Analytics (anonymized traffic measurement) and Google AdSense (advertising, which may use cookies to show and measure ads), and only if you accept them in the cookie banner. You can decline and still use PulseAI in full; if you decline, no analytics or advertising scripts load. You can also manage Google's ad personalisation at adssettings.google.com. Newsletter signups are confirmed by email (double opt-in) before we send you anything.</p>
              : <p>We use cookies only through Google Analytics for anonymized traffic measurement, and only if you accept them in the cookie banner. You can decline and still use PulseAI in full. We do not use tracking cookies for advertising. Newsletter signups are confirmed by email (double opt-in) before we send you anything.</p>}

            <h2>7. Changes</h2>
            <p>We may update this Privacy Policy from time to time. Continued use of the Service after changes constitutes acceptance.</p>

            <h2>8. Contact</h2>
            <p>For privacy questions, contact <EmailLink variant="inline" to="support@pulseaibrief.com">support@pulseaibrief.com</EmailLink>.</p>
          </div>
        </article>
      </SiteChrome>
    </>
  );
}
