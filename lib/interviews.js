const fs = require('fs')
const path = require('path')
const matter = require('gray-matter')

// Server-side only. Interviews are Markdown files in posts/interviews/. A file is published only
// when its frontmatter says `approved: true`, meaning the guest has approved the final text in
// writing. Anything else is ignored everywhere: the archive, the page, and the sitemap.
function dir() {
  return path.join(/*turbopackIgnore: true*/ process.cwd(), 'posts', 'interviews')
}

function httpsUrl(value) {
  try {
    const u = new URL(String(value))
    return u.protocol === 'https:' ? u.toString() : ''
  } catch {
    return ''
  }
}

function text(value, max) {
  return String(value == null ? '' : value).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max)
}

function cleanLinks(value) {
  return (Array.isArray(value) ? value : [])
    .map(l => ({ label: text(l && l.label, 40), url: httpsUrl(l && l.url) }))
    .filter(l => l.label && l.url)
    .slice(0, 5)
}

function load() {
  const full = dir()
  if (!fs.existsSync(full)) return []
  return fs
    .readdirSync(full)
    .filter(f => f.endsWith('.md') && f !== 'README.md')
    .map(f => {
      const { data, content } = matter(fs.readFileSync(path.join(full, f), 'utf8'))
      return { slug: f.replace(/\.md$/, ''), data, content }
    })
    .filter(item => item.data.approved === true && item.data.title && item.data.guest && item.data.date)
}

function shape(item) {
  const d = item.data
  return JSON.parse(JSON.stringify({
    slug: item.slug,
    title: text(d.title, 160),
    guest: text(d.guest, 80),
    role: text(d.role, 120),
    company: text(d.company, 80),
    date: d.date,
    dateModified: d.dateModified || d.date,
    excerpt: text(d.excerpt, 300),
    seoTitle: text(d.seoTitle, 70),
    seoDescription: text(d.seoDescription, 170),
    photo: httpsUrl(d.photo),
    links: cleanLinks(d.links),
  }))
}

function listInterviews() {
  return load().map(shape).sort((a, b) => new Date(b.date) - new Date(a.date))
}

function getInterview(slug) {
  const item = load().find(i => i.slug === slug)
  return item ? { frontmatter: shape(item), content: item.content } : null
}

module.exports = { listInterviews, getInterview }
