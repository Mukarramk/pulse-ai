import Link from 'next/link'

const ADS_ON = !!process.env.NEXT_PUBLIC_ADSENSE_CLIENT

export default function ConsentBanner({ onChoose }) {
  return (
    <div role="region" aria-label="Cookie consent" className="consent-banner">
      <p>
        {ADS_ON
          ? 'We use Google Analytics and Google AdSense cookies to understand how PulseAI is used and to show ads. They stay off unless you accept.'
          : 'We use Google Analytics cookies to understand how PulseAI is used. They stay off unless you accept.'}{' '}
        <Link href="/privacy">Privacy policy</Link>
      </p>
      <div className="consent-actions">
        <button type="button" onClick={() => onChoose('denied')} className="consent-btn consent-btn-secondary">Decline</button>
        <button type="button" onClick={() => onChoose('granted')} className="consent-btn">Accept</button>
      </div>
    </div>
  )
}
