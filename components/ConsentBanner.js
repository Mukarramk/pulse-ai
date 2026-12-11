import Link from 'next/link'

export default function ConsentBanner({ onChoose }) {
  return (
    <div role="region" aria-label="Cookie consent" className="consent-banner">
      <p>
        We use Google Analytics cookies to understand how PulseAI is used. They stay off unless you accept.{' '}
        <Link href="/privacy">Privacy policy</Link>
      </p>
      <div className="consent-actions">
        <button type="button" onClick={() => onChoose('denied')} className="consent-btn consent-btn-secondary">Decline</button>
        <button type="button" onClick={() => onChoose('granted')} className="consent-btn">Accept</button>
      </div>
    </div>
  )
}
