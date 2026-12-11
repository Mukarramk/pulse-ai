import { useState } from 'react'

const LABELS = {
  monthly: 'Start Free Trial (₹199/month)',
  annual: 'Start Free Trial (₹1,999/year)',
}
const DESCRIPTIONS = {
  monthly: 'PulseAI Pro Monthly — ₹199/month after trial',
  annual: 'PulseAI Pro Annual — ₹1,999/year after trial',
}

// Razorpay's checkout script is loaded only when someone actually starts checkout.
function loadRazorpay() {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'))
  if (window.Razorpay) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('Could not load the payment window. Check your connection and try again.'))
    document.head.appendChild(s)
  })
}

export default function PremiumButton({ planType = 'monthly', userEmail }) {
  const [loading, setLoading] = useState(false)
  const [localEmail, setLocalEmail] = useState(userEmail || '')
  const [message, setMessage] = useState(null) // { type: 'error' | 'success', text }

  const handleClick = async () => {
    const emailToUse = (userEmail || localEmail || '').trim()

    if (!emailToUse || !emailToUse.includes('@')) {
      setMessage({ type: 'error', text: 'Please enter a valid email address first.' })
      return
    }

    setLoading(true)
    setMessage(null)
    try {
      const [res] = await Promise.all([
        fetch('/api/create-checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: emailToUse, planType, gateway: 'razorpay' }),
        }),
        loadRazorpay(),
      ])
      const data = await res.json().catch(() => ({}))

      if (!res.ok || data.error) {
        setMessage({ type: 'error', text: data.error || 'Could not start checkout. Please try again.' })
        setLoading(false)
        return
      }

      try { localStorage.setItem('pulse_email', emailToUse) } catch {}

      const rzp = new window.Razorpay({
        key: data.keyId,
        subscription_id: data.subscriptionId,
        name: 'PulseAI',
        description: DESCRIPTIONS[planType],
        prefill: { email: emailToUse },
        theme: { color: '#2563eb' },
        modal: { ondismiss: () => setLoading(false) },
        handler: function () {
          setMessage({
            type: 'success',
            text: 'Your 30-day free trial is starting. We are emailing you a sign-in link — open it to unlock Deep Dives. Nothing after a few minutes? Use Sign in at the top of the page.',
          })
          setLoading(false)
        },
      })
      rzp.open()
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Something went wrong. Please try again.' })
      setLoading(false)
    }
  }

  return (
    <div>
      {!userEmail && (
        <>
          <label htmlFor={`pro-email-${planType}`} className="sr-only">Email for your PulseAI Pro account</label>
          <input
            id={`pro-email-${planType}`}
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={localEmail}
            onChange={(e) => setLocalEmail(e.target.value)}
            className="plan-email"
          />
        </>
      )}
      <button type="button" onClick={handleClick} disabled={loading} className="plan-button">
        {loading ? 'Starting...' : LABELS[planType]}
      </button>
      {message && (
        <p
          role={message.type === 'error' ? 'alert' : 'status'}
          style={{ margin: '10px 0 0', fontSize: '13px', lineHeight: 1.5, color: message.type === 'error' ? '#b91c1c' : '#047857' }}
        >
          {message.text}
        </p>
      )}
    </div>
  )
}
