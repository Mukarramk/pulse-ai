// "2026-11-07" or an ISO timestamp -> "7 November 2026". Anything unparseable is returned unchanged.
function formatDate(value) {
  if (!value) return ''
  const d = new Date(value)
  if (!Number.isFinite(d.getTime())) return String(value)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

// Rough reading time for a body of markdown text.
function readingMinutes(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / 220))
}

// Headings (## and ###) from markdown, ignoring fenced code blocks.
function outline(markdown) {
  const out = []
  let fenced = false
  for (const line of String(markdown || '').split('\n')) {
    if (/^```/.test(line)) { fenced = !fenced; continue }
    if (fenced) continue
    const m = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line)
    if (m) out.push(m[2].replace(/[*_`]/g, ''))
  }
  return out
}

// Stories entered by hand can carry the two characters "\\n" instead of a line break.
function storyParagraphs(text) {
  return String(text || '').replace(/\\n/g, '\n').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
}

module.exports = { formatDate, readingMinutes, outline, storyParagraphs }
