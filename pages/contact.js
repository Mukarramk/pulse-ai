import Head from 'next/head'
import SiteChrome from '../components/SiteChrome'
import { CONTACT_EMAIL } from '../lib/site'

export default function Contact() {
  const subject = encodeURIComponent('PulseAI reader enquiry')
  const body = encodeURIComponent('Hello PulseAI team,\n\nI am getting in touch about:\n\n')
  return (
    <SiteChrome active="/contact">
      <Head>
        <title>Contact PulseAI</title>
        <meta name="description" content="Contact PulseAI with reader feedback, corrections, story tips and general enquiries." />
        <meta property="og:title" content="Contact PulseAI" />
        <meta property="og:description" content="Contact PulseAI with reader feedback, corrections, story tips and general enquiries." />
      </Head>
      <section className="page-hero">
        <p className="eyebrow">Get in touch</p>
        <h1 className="page-title">We’re listening.</h1>
        <p className="page-lede">Send a question, suggest a story, flag a correction or share feedback about your reading experience.</p>
      </section>
      <section className="contact-panel">
        <div>
          <h2>Email the PulseAI team</h2>
          <p>For reader enquiries and editorial feedback, email us directly. Please include the article URL when reporting a possible correction.</p>
          <a className="page-button" href={`mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`}>Email PulseAI</a>
        </div>
        <div className="contact-address">
          <span className="eyebrow">Email</span>
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          <span className="contact-note">For urgent account or billing matters, include the email address associated with your subscription. Do not send payment card details.</span>
        </div>
      </section>
    </SiteChrome>
  )
}
