import { createContext, useContext, useEffect, useState } from 'react'

// Shared by every page: whether the cookie banner has been answered and whether the reader is a Pro
// member. Ads use it so that Pro members never see them and third-party ad code never loads for them.
const MemberContext = createContext({ ready: false, isPro: false, consent: null })

export function MemberProvider({ consent, children }) {
  const [state, setState] = useState({ ready: false, isPro: false })
  useEffect(() => {
    let alive = true
    fetch('/api/check-premium')
      .then(r => r.json())
      .then(d => { if (alive) setState({ ready: true, isPro: !!(d && d.isPremium) }) })
      // If the check fails we cannot promise an ad-free page, so we treat the reader as free.
      .catch(() => { if (alive) setState({ ready: true, isPro: false }) })
    return () => { alive = false }
  }, [])
  return <MemberContext.Provider value={{ ...state, consent }}>{children}</MemberContext.Provider>
}

export function useMember() {
  return useContext(MemberContext)
}
