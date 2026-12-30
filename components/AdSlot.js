import { useEffect, useRef } from 'react'
import Script from 'next/script'
import { useMember } from './MemberContext'
import { activeSponsor, trackedUrl } from '../lib/sponsors'

const SIZES = {
  leaderboard: { minHeight: 90, format: 'horizontal' },
  inline: { minHeight: 120, format: 'fluid' },
  sidebar: { minHeight: 250, format: 'rectangle' },
}

// One place for every ad. What it shows:
//  - Pro members: nothing, ever.
//  - A direct sponsor booked in data/sponsors.json for this placement, labelled "Sponsored".
//  - AdSense configured (client id + this slot's id) and the visitor accepted cookies: a Google ad.
//  - Otherwise: our own clearly labelled promotion if `house` is set, else nothing.
// Slot ids come from environment variables, so ads can be switched on without a code change.
export default function AdSlot({ slotId, variant = 'inline', placement, house = false, className = '' }) {
  const { ready, isPro, consent } = useMember()
  const pushedRef = useRef(false)
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT
  const size = SIZES[variant] || SIZES.inline
  const adsenseOn = !!(clientId && slotId)
  const showGoogle = ready && !isPro && adsenseOn && consent === 'granted'

  useEffect(() => {
    if (!showGoogle || pushedRef.current) return
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
      pushedRef.current = true
    } catch {
      // The ad script may be blocked by the browser; the page is unaffected.
    }
  }, [showGoogle])

  const where = placement || variant
  const sponsor = activeSponsor(where)
  // Our own sponsor and house boxes are part of the server-rendered page, held invisible until we
  // know the reader is not a Pro member. That keeps their space, so the page does not jump when
  // they appear.
  const holdSpace = !ready && (sponsor || (house && !adsenseOn))
  if (isPro || (!ready && !holdSpace)) return null
  const hidden = holdSpace ? { visibility: 'hidden' } : undefined

  if (sponsor) {
    return (
      <aside aria-label="Sponsored" style={hidden} className={`pulse-ad-slot pulse-sponsor pulse-ad-${variant} ${className}`.trim()}>
        <div className="pulse-ad-kicker">Sponsored</div>
        <div className="pulse-house-body">
          {sponsor.logo ? <img src={sponsor.logo} alt="" className="pulse-sponsor-logo" loading="lazy" referrerPolicy="no-referrer" /> : null}
          <div className="pulse-sponsor-text">
            <strong className="pulse-house-title">{sponsor.name}</strong>
            <p className="pulse-house-copy">{sponsor.tagline}</p>
          </div>
          <a className="pulse-house-cta" href={trackedUrl(sponsor, where)} target="_blank" rel="sponsored noopener">{sponsor.cta}</a>
        </div>
      </aside>
    )
  }

  if (!adsenseOn) {
    if (!house) return null
    return (
      <aside aria-label="From the publisher" style={hidden} className={`pulse-ad-slot pulse-ad-house pulse-ad-${variant} ${className}`.trim()}>
        <div className="pulse-ad-kicker">From the publisher</div>
        <div className="pulse-house-body">
          <div>
            <strong className="pulse-house-title">Abeda Digital</strong>
            <p className="pulse-house-copy">We chase sustainable growth for brands: visitors, sales and engagement.</p>
          </div>
          <a className="pulse-house-cta" href="https://www.abedadigital.com/" target="_blank" rel="noopener">Visit Abeda Digital</a>
        </div>
      </aside>
    )
  }

  if (!showGoogle) return null

  return (
    <>
    <Script
      id="pulse-adsense"
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${clientId}`}
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
    <aside aria-label="Advertisement" className={`pulse-ad-slot pulse-ad-${variant} ${className}`.trim()} style={{ minHeight: `${size.minHeight}px` }}>
      <div className="pulse-ad-kicker">Advertisement</div>
      <ins
        className="adsbygoogle"
        style={{ display: 'block', minHeight: `${size.minHeight - 24}px` }}
        data-ad-client={clientId}
        data-ad-slot={slotId}
        data-ad-format={size.format}
        data-full-width-responsive="true"
      />
    </aside>
    </>
  )
}
