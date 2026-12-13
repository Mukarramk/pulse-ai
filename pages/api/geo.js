// Returns the visitor's country, city and time zone (set by Vercel at the edge). Nothing is stored.
// The country defaults to IN when the header is absent, e.g. in local development; city and time
// zone are then left out and the browser falls back to the device's own time zone.
function clean(value, max) {
  if (!value) return ''
  let v = String(value)
  try { v = decodeURIComponent(v) } catch {}
  return v.replace(/[\u0000-\u001f<>"'`\\]/g, '').trim().slice(0, max)
}

export default function handler(req, res) {
  const country = String(req.headers['x-vercel-ip-country'] || 'IN').toUpperCase().slice(0, 2)
  const city = clean(req.headers['x-vercel-ip-city'], 60)
  const timeZone = clean(req.headers['x-vercel-ip-timezone'], 60)
  res.setHeader('Cache-Control', 'private, no-store')
  res.status(200).json({ country, city, timeZone })
}
