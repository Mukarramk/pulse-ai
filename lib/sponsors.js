// Sponsors live in data/sponsors.json. Edit that file (on GitHub or locally), commit, and the site
// and the newsletter pick the change up on the next deploy. Nothing here calls an ad network.
//
// One entry looks like:
//   { "id": "acme-jan", "name": "Acme", "tagline": "One line about Acme (140 characters max).",
//     "url": "https://acme.example/pulseai", "logo": "https://acme.example/logo.png", "cta": "Try Acme",
//     "slots": ["leaderboard", "newsletter"], "start": "2027-01-05", "end": "2027-02-01" }
// Dates are India dates. `start` is the first day it shows, `end` is the first day it no longer shows.
const raw = require('../data/sponsors.json')

const SLOTS = ['leaderboard', 'inline', 'article', 'newsletter']

function text(value, max) {
  return String(value == null ? '' : value).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max)
}

function httpsUrl(value) {
  try {
    const u = new URL(String(value))
    return u.protocol === 'https:' ? u.toString() : ''
  } catch {
    return ''
  }
}

function day(value) {
  const v = String(value || '')
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''
}

// Returns a cleaned sponsor or null when the entry is incomplete or unsafe (e.g. not https).
function normalise(entry) {
  if (!entry || entry.active === false) return null
  const url = httpsUrl(entry.url)
  const name = text(entry.name, 60)
  const tagline = text(entry.tagline, 140)
  const start = day(entry.start)
  const end = day(entry.end)
  const slots = (Array.isArray(entry.slots) ? entry.slots : []).filter(s => SLOTS.includes(s))
  if (!url || !name || !tagline || !start || !end || !slots.length) return null
  return {
    id: text(entry.id || name, 40).toLowerCase().replace(/[^a-z0-9-]+/g, '-') || 'sponsor',
    name, tagline, url, start, end, slots,
    logo: httpsUrl(entry.logo),
    cta: text(entry.cta, 24) || 'Learn more',
  }
}

function todayInIndia(now) {
  return now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

// The sponsor to show in `slot` right now, or null. If two overlap, the earlier start wins.
function activeSponsor(slot, now = new Date(), list = raw.sponsors) {
  const today = todayInIndia(now)
  return (Array.isArray(list) ? list : [])
    .map(normalise)
    .filter(s => s && s.slots.includes(slot) && s.start <= today && today < s.end)
    .sort((a, b) => a.start.localeCompare(b.start))[0] || null
}

// Adds tracking so the sponsor can see PulseAI traffic in their own analytics.
function trackedUrl(sponsor, slot) {
  const u = new URL(sponsor.url)
  u.searchParams.set('utm_source', 'pulseai')
  u.searchParams.set('utm_medium', 'sponsor')
  u.searchParams.set('utm_campaign', sponsor.id)
  u.searchParams.set('utm_content', slot)
  return u.toString()
}

module.exports = { activeSponsor, trackedUrl, normalise, SLOTS }
