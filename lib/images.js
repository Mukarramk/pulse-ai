// Story image helpers. Plain functions so both pages and the newsletter can use them.

// Hosts whose image service resizes with a ?w= parameter.
const RESIZABLE_HOSTS = new Set(['platform.theverge.com'])
const HTTPS_IMAGE_HOSTS = new Set(['eu-startups.com', 'www.eu-startups.com'])

// Feed HTML escapes "&" in image URLs. Left encoded, the "#" in "&#038;" cuts off the query string.
function cleanImageUrl(value) {
  if (typeof value !== 'string' || !value) return value || null
  const decoded = value.replace(/&(?:amp;)*(?:#0*38;|#x0*26;|amp;)/gi, '&')

  // The Rerun lead image is supplied over HTTP by EU-Startups. Browsers block
  // that request on PulseAI's HTTPS pages, so upgrade only this verified host.
  try {
    const url = new URL(decoded)
    if (url.protocol === 'http:' && HTTPS_IMAGE_HOSTS.has(url.hostname)) {
      url.protocol = 'https:'
      return url.toString()
    }
  } catch {}

  return decoded
}

function sizedImage(value, width) {
  const clean = cleanImageUrl(value)
  try {
    const url = new URL(clean)
    if (!RESIZABLE_HOSTS.has(url.hostname)) return clean
    url.searchParams.set('w', String(width))
    return url.toString()
  } catch {
    return clean
  }
}

// Props for an <img>: a default src, plus a srcSet when the host can resize.
function responsiveImage(value, widths, sizes) {
  const src = sizedImage(value, widths[widths.length - 1])
  if (sizedImage(value, widths[0]) === src) return { src }
  return { src, sizes, srcSet: widths.map(w => `${sizedImage(value, w)} ${w}w`).join(', ') }
}

// Local PNG and JPEG files that have a smaller WebP copy next to them.
const WEBP_COPIES = new Set([
  '/images/two-audience-internet-machine-consumers.png',
  '/images/Wide Dynapic Anthropic image.png',
  '/images/AI Chatbots and Child Safety.png',
  '/images/trusted-data-fabric.jpeg',
  '/vanita-ghumnani-editor-in-chief.jpeg',
])

function webpCopy(path) {
  if (!WEBP_COPIES.has(path)) return null
  return encodeURI(path.replace(/\.(png|jpe?g)$/i, '-small.webp'))
}

module.exports = { cleanImageUrl, sizedImage, responsiveImage, webpCopy, WEBP_COPIES }
