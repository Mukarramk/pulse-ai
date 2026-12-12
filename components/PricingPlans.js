import { useEffect, useState } from 'react'
import PremiumButton from './PremiumButton'

function ProCard({ label, price, unit, note, planType, userEmail, highlight }) {
  return (
    <div className={`canva-plan-card${highlight ? ' canva-plan-card-best' : ''}`}>
      {highlight && <span className="canva-plan-badge">Save 25% Annually</span>}
      <div className="canva-plan-head">
        <h3 className="canva-plan-title">{label === 'Monthly' ? 'PulseAI Pro' : 'PulseAI Pro (Annual)'}</h3>
        {highlight && <span className="canva-plan-save">Best value</span>}
      </div>
      <div className="canva-plan-price">
        {price}<span className="canva-plan-unit">{unit}</span>
      </div>
      <p className="canva-plan-note">{note}</p>
      <ul className="canva-plan-features">
        <li><span className="canva-check">✓</span> 100% Ad-Free Reading: All AdSense slots removed</li>
        <li><span className="canva-check">✓</span> Full Deep Dives Library: Teardowns, cost models &amp; CTO playbooks</li>
        <li><span className="canva-check">✓</span> Dated Brief Archive: Searchable historical editions</li>
        <li><span className="canva-check">✓</span> Passwordless Magic-Link sign-in across devices</li>
      </ul>
      <PremiumButton planType={planType} userEmail={userEmail} />
    </div>
  )
}

function FreeCard() {
  return (
    <div className="canva-plan-card canva-plan-card-free">
      <div className="canva-plan-head">
        <h3 className="canva-plan-title">Daily Reader</h3>
        <span className="canva-plan-badge-free">Free Forever</span>
      </div>
      <div className="canva-plan-price">
        ₹0<span className="canva-plan-unit">/ month</span>
      </div>
      <p className="canva-plan-note">Supported by non-intrusive Google AdSense placements.</p>
      <ul className="canva-plan-features">
        <li><span className="canva-check-green">✓</span> Morning Daily Brief email at 7:30 AM IST</li>
        <li><span className="canva-check-green">✓</span> Today's Pulse with Engineer / PM / Founder lenses</li>
        <li><span className="canva-check-green">✓</span> Full access to the deduplicated Intelligence Wire</li>
      </ul>
      <a href="/#subscribe" className="canva-plan-free-cta">Subscribe Free Above</a>
    </div>
  )
}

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
      <div className="canva-plan-card" style={{ maxWidth: '520px', margin: '0 auto', textAlign: 'center' }}>
        <div className="canva-plan-title" style={{ fontSize: 18 }}>Coming soon outside India</div>
        <p className="canva-plan-note" style={{ margin: '8px 0 16px' }}>
          PulseAI Pro is currently available to readers in India. Subscribe to the free daily brief and we will tell you when international plans open.
        </p>
        <a href="/#subscribe" className="canva-plan-free-cta" style={{ display: 'inline-block' }}>Subscribe to the free brief</a>
      </div>
    )
  }

  return (
    <>
      <p className="canva-plan-region">Prices in Indian rupees (₹)</p>
      <div className="canva-plan-grid">
        <FreeCard />
        <ProCard label="Monthly" price="₹199" unit="/month" note="Billed monthly after the 30-day trial" planType="monthly" userEmail={userEmail} />
        <ProCard label="Annual" price="₹1,999" unit="/year" note="Two months free. Billed yearly after the 30-day trial" planType="annual" userEmail={userEmail} highlight />
      </div>
    </>
  )
}