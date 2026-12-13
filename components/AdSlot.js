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

  // No dev placeholders on the public site: show a slot only when ads are configured and consented.
  if (isPremium || !clientId || !slotId || !consentGranted) return null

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
