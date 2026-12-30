import { useState } from 'react'
import Link from 'next/link'

// Share buttons (WhatsApp, LinkedIn, X, copy link) plus a short "keep reading" list.
// Shared links carry utm_source=share so we can see how much traffic readers send each other.
export function ShareBar({ url, title }) {
  const [copied, setCopied] = useState(false)
  const tagged = `${url}${url.includes('?') ? '&' : '?'}utm_source=share&utm_medium=reader&utm_campaign=share-bar`
  const enc = encodeURIComponent
  const copy = async () => {
    try { await navigator.clipboard.writeText(tagged); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch {}
  }
  return (
    <div className="share-bar" role="group" aria-label="Share this page">
      <span className="share-label">Share</span>
      <a href={`https://wa.me/?text=${enc(`${title} ${tagged}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${enc(tagged)}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
      <a href={`https://twitter.com/intent/tweet?text=${enc(title)}&url=${enc(tagged)}`} target="_blank" rel="noopener noreferrer">X</a>
      <button type="button" onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
    </div>
  )
}

export function RelatedReads({ items, title = 'Keep reading' }) {
  if (!items || items.length === 0) return null
  return (
    <aside className="related-reads" aria-labelledby="related-reads-title">
      <h2 id="related-reads-title">{title}</h2>
      <ul>
        {items.map(i => (
          <li key={i.href}>
            <span className="related-label">{i.label}</span>
            <Link href={i.href}>{i.title}</Link>
          </li>
        ))}
      </ul>
    </aside>
  )
}
