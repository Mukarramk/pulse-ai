import { useState } from 'react'

// A normal mailto link plus fallbacks for readers whose browser has no mail app set up
// (a plain mailto link then does nothing). Pass raw, unencoded subject and body text.
function composeLinks(to, subject = '', body = '') {
  const t = encodeURIComponent(to)
  const s = encodeURIComponent(subject)
  const b = encodeURIComponent(body)
  return {
    mailto: `mailto:${to}${subject || body ? `?subject=${s}&body=${b}` : ''}`,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${t}&su=${s}&body=${b}`,
    outlook: `https://outlook.office.com/mail/deeplink/compose?to=${t}&subject=${s}&body=${b}`,
  }
}

function CopyAddress({ to }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(to)
    } catch {
      // Older browsers: fall back to a temporary text field.
      try {
        const el = document.createElement('textarea')
        el.value = to
        el.setAttribute('readonly', '')
        el.style.position = 'fixed'
        el.style.opacity = '0'
        document.body.appendChild(el)
        el.select()
        document.execCommand('copy')
        document.body.removeChild(el)
      } catch {
        return
      }
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button type="button" className="email-copy" onClick={copy} aria-live="polite">
      {copied ? 'Copied' : 'Copy address'}
    </button>
  )
}

/**
 * variant "button" (default): children is the button text; className styles the main link.
 * variant "inline": children is usually the address itself, for use inside sentences.
 */
export default function EmailLink({ to, subject, body, className, children, variant = 'button' }) {
  const links = composeLinks(to, subject, body)
  const label = children || to

  return (
    <span className={variant === 'inline' ? 'email-link email-link-inline' : 'email-link'}>
      <a className={className} href={links.mailto}>{label}</a>
      <span className="email-fallback">
        {variant === 'button' ? <span className="email-fallback-lead">No mail app opens? </span> : null}
        <a href={links.gmail} target="_blank" rel="noopener noreferrer">Open in Gmail</a>
        <span aria-hidden="true"> · </span>
        <a href={links.outlook} target="_blank" rel="noopener noreferrer">Outlook</a>
        <span aria-hidden="true"> · </span>
        <CopyAddress to={to} />
      </span>
    </span>
  )
}
