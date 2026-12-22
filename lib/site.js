// Single source of truth for the public site URL.
// Set NEXT_PUBLIC_SITE_URL in Vercel to your custom domain (no trailing slash).
// The production-domain fallback prevents preview URLs leaking into canonicals and the sitemap.
const FALLBACK = 'https://www.pulseaibrief.com'

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || FALLBACK).replace(/\/+$/, '')
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'hello@pulseaibrief.com'

const PARTNERSHIPS_EMAIL = process.env.PARTNERSHIPS_EMAIL || 'partnerships@pulseaibrief.com'

module.exports = { SITE_URL, CONTACT_EMAIL, PARTNERSHIPS_EMAIL }
