import { useEffect, useState } from 'react'
import PremiumButton from './PremiumButton'

function PlanCard({ label, price, unit, note, planType, userEmail, highlight }) {
  return (
    <div className={`plan-card${highlight ? ' plan-card-best' : ''}`}>
      {highlight && <div className="plan-badge">Best value</div>}
      <div className="plan-label">{label}</div>
      <div className="plan-price">{price}<span>{unit}</span></div>
      <p className="plan-note">{note}</p>
      <PremiumButton planType={planType} userEmail={userEmail} />
    </div>
  )
}

// Plans for readers in India; everyone else is invited to the free brief. The country is read on the
// client so the pages that use this can stay cached.
export default function PricingPlans({ userEmail: emailProp = '' }) {
  const [country, setCountry] = useState('IN')
  const [storedEmail, setStoredEmail] = useState('')

  useEffect(() => {
    try { setStoredEmail(localStorage.getItem('pulse_email') || '') } catch {}
    fetch('/api/geo')
      .then(r => r.json())
      .then(d => d && d.country && setCountry(d.country))
      .catch(() => {})
  }, [])

  const userEmail = emailProp || storedEmail

  if (country !== 'IN') {
    return (
      <div className="plan-card" style={{ maxWidth: '520px', margin: '0 auto', textAlign: 'center' }}>
        <div className="plan-label">Coming soon outside India</div>
        <p className="plan-note" style={{ margin: '8px 0 16px' }}>
          PulseAI Pro is currently available to readers in India. Subscribe to the free daily brief and we will tell you when international plans open.
        </p>
        <a href="/#subscribe" className="load-more" style={{ display: 'inline-block', textDecoration: 'none' }}>Subscribe to the free brief</a>
      </div>
    )
  }
  return (
    <>
      <p className="pricing-region">Prices in Indian rupees (₹)</p>
      <div className="plan-grid">
        <PlanCard label="Monthly" price="₹199" unit="/month" note="Billed monthly after the 30-day trial" planType="monthly" userEmail={userEmail} />
        <PlanCard label="Annual" price="₹1,999" unit="/year" note="Two months free. Billed yearly after the 30-day trial" planType="annual" userEmail={userEmail} highlight />
      </div>
    </>
  )
}
