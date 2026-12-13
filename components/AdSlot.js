import { useEffect, useRef } from 'react'

const AD_DIMENSIONS = {
  leaderboard: { minHeight: 90, label: 'Advertisement · 728×90', format: 'horizontal' },
  inline: { minHeight: 120, label: 'Advertisement · Sponsored Slot', format: 'fluid' },
  sidebar: { minHeight: 250, label: 'Advertisement · 300×250', format: 'rectangle' },
}

export default function AdSlot({
  slotId,
  variant = 'inline',
  isPremium = false,
  consentGranted = false,
  className = '',
  house = false,
}) {
  const pushedRef = useRef(false)
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT
  const config = AD_DIMENSIONS[variant] || AD_DIMENSIONS.inline

  useEffect(() => {
    if (isPremium || !consentGranted || !clientId || !slotId || pushedRef.current) return
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
      pushedRef.current = true
    } catch {
      // Ignore AdSense push errors when uninitialized or blocked
    }
  }, [isPremium, consentGranted, clientId, slotId])

  if (isPremium) return null

  // Until AdSense is configured, the slot can carry our own clearly-labelled house promotion.
  if (!clientId || !slotId) {
    if (!house) return null
    return (
      <aside aria-label="From the publisher" className={`pulse-ad-slot pulse-ad-house ${className}`.trim()}>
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

  // Third-party ads only after the visitor has consented.
  if (!consentGranted) return null

  return (
    <aside
      aria-label="Advertisement"
      className={`pulse-ad-slot pulse-ad-${variant} ${className}`.trim()}
      style={{ minHeight: `${config.minHeight}px` }}
    >
      <div className="pulse-ad-kicker">Advertisement</div>
      <ins
        className="adsbygoogle"
        style={{ display: 'block', minHeight: `${config.minHeight - 24}px` }}
        data-ad-client={clientId}
        data-ad-slot={slotId}
        data-ad-format={config.format}
        data-full-width-responsive="true"
      />
    </aside>
  )
}
