// Server-only helper: picks a few other published pieces to link from an article page.
// Links between our own pages help readers keep reading and help search engines find every page.
const fs = require('fs')
const path = require('path')
const matter = require('gray-matter')

function readDir(subdirs, urlPrefix, label) {
  const dir = path.join(process.cwd(), 'posts', ...subdirs)
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.md') && f !== 'README.md')
    .map(f => {
      const { data } = matter(fs.readFileSync(path.join(dir, f), 'utf8'))
      const slug = f.replace(/\.md$/, '')
      return { slug, href: `${urlPrefix}/${slug}`, title: data.title || slug, label, date: data.date ? String(data.date) : '' }
    })
}

// Newest first, never the page being viewed. Reviews and guides are mixed so each page links across types.
function getRelated(currentHref, limit = 3) {
  const all = [...readDir(['reviews'], '/reviews', 'Review'), ...readDir([], '/blog', 'Guide')]
    .filter(p => p.href !== currentHref)
    .sort((a, b) => b.date.localeCompare(a.date))
  return all.slice(0, limit).map(({ href, title, label }) => ({ href, title, label }))
}

module.exports = { getRelated }
