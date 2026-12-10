// Returns the visitor's country (set by Vercel at the edge) so pricing can be chosen on the client.
// Defaults to IN when the header is absent, e.g. in local development.
export default function handler(req, res) {
  const country = String(req.headers['x-vercel-ip-country'] || 'IN').toUpperCase().slice(0, 2)
  res.setHeader('Cache-Control', 'private, no-store')
  res.status(200).json({ country })
}
