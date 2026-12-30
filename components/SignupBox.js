import { sendGAEvent } from '@next/third-parties/google'
import { useState } from 'react'

// Free newsletter signup for article pages. Posts to /api/subscribe and sends along
// where the reader came from (UTM tags and page path) so channel results can be compared.
// The value is only stored by the API when the optional attribution columns exist.
function readAttribution() {
  const out = { page: window.location.pathname }
  try {
    const q = new URLSearchParams(window.location.search)
    ;['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(k => {
      const v = q.get(k)
      if (v) out[k] = v.slice(0, 100)
    })
    // Keep the first-touch tags for visitors who read a second page before signing up.
    if (out.utm_source) sessionStorage.setItem('pulse_attr', JSON.stringify(out))
    else {
      const saved = sessionStorage.getItem('pulse_attr')
      if (saved) return { ...JSON.parse(saved), page: out.page }
    }
  } catch {}
  return out
}

export default function SignupBox({ idPrefix = 'article', heading = 'Get the daily AI brief, free', sub = 'The stories that matter, with a clear read on what changes. One email a day. Unsubscribe any time.', compact = false }) {
  const [status, setStatus] = useState({ type: 'idle', message: '' })

  const onSubmit = async (e) => {
    e.preventDefault()
    const form = e.target
    const email = form.email.value
    setStatus({ type: 'loading', message: 'Subscribing...' })
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, website: form.website ? form.website.value : '', attribution: readAttribution() }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setStatus({ type: 'success', message: 'Almost done. Check your inbox and click the link to confirm your subscription.' })
        form.reset()
        // Recorded only after analytics consent, when Google Analytics has loaded.
        if (window.dataLayer) sendGAEvent('event', 'newsletter_signup_request', { signup_page: window.location.pathname })
      } else {
        setStatus({ type: 'error', message: data.error || 'Something went wrong. Please try again.' })
      }
    } catch {
      setStatus({ type: 'error', message: 'Network error. Please try again.' })
    }
  }

  return (
    <section className={`subscribe-section signup-box${compact ? ' signup-box-compact' : ''}`} aria-labelledby={`${idPrefix}-signup-title`}>
      <h2 className="subscribe-title" id={`${idPrefix}-signup-title`}>{heading}</h2>
      <p className="subscribe-sub">{sub}</p>
      {status.type === 'success' ? (
        <div className="subscribe-success" role="status" style={{ margin: 0 }}>{status.message}</div>
      ) : (
        <form className="subscribe-form" onSubmit={onSubmit}>
          <label htmlFor={`${idPrefix}-email`} className="sr-only">Email address</label>
          <input id={`${idPrefix}-email`} name="email" type="email" autoComplete="email" placeholder="you@example.com" required className="subscribe-input" disabled={status.type === 'loading'} />
          <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
          <button type="submit" className="subscribe-button" disabled={status.type === 'loading'}>
            {status.type === 'loading' ? 'Subscribing...' : 'Subscribe free'}
          </button>
        </form>
      )}
      {status.type === 'error' ? <p className="subscribe-error" role="alert">{status.message}</p> : null}
    </section>
  )
}
