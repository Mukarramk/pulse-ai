// Server-only helper: picks other published pieces to link from a page.
// Links between our own pages help readers keep reading and help search engines find every page.
const fs = require('fs')
const path = require('path')
const matter = require('gray-matter')
const { TOPIC_PIECES } = require('./topics')

function readDir(subdirs, urlPrefix, label) {
  const dir = path.join(process.cwd(), 'posts', ...subdirs)
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.md') && f !== 'README.md')
    .map(f => {
      const { data } = matter(fs.readFileSync(path.join(dir, f), 'utf8'))
      const date = data.date ? new Date(data.date).toISOString().slice(0, 10) : ''
      return { href: `${urlPrefix}/${f.replace(/\.md$/, '')}`, title: data.title || f, label, date, topic: data.topic }
    })
}

// All our own pieces, newest first.
function allPieces() {
  return [
    ...readDir(['reviews'], '/reviews', 'Review'),
    ...readDir([], '/blog', 'Guide'),
    ...readDir(['deep-dives'], '/deep-dives', 'Deep Dive'),
  ].sort((a, b) => b.date.localeCompare(a.date) || a.href.localeCompare(b.href))
}

const link = ({ href, title, label }) => ({ href, title, label })

// A piece is in a topic if lib/topics.js lists it, or the article says `topic:` itself.
function topicLists(pieces) {
  return Object.entries(TOPIC_PIECES).map(([topic, listed]) =>
    [topic, new Set([...listed, ...pieces.filter(p => p.topic === topic).map(p => p.href)])])
}

// The first link is always the next older piece (wrapping round), so every page receives at least
// one link. The rest share a topic with the current page, then fall back to the newest.
function getRelated(currentHref, limit = 3, exclude = []) {
  const all = allPieces()
  const at = all.findIndex(p => p.href === currentHref)
  const skip = new Set([currentHref, ...exclude])
  const topics = topicLists(all).map(([, set]) => set).filter(set => set.has(currentHref))
  const shared = p => topics.filter(set => set.has(p.href)).length
  const ring = at >= 0 ? [...all.slice(at + 1), ...all.slice(0, at)] : all
  const ordered = [ring[0], ...all.filter(shared).sort((a, b) => shared(b) - shared(a)), ...all]
  const picked = []
  for (const p of ordered) {
    if (picked.length === limit) break
    if (p && !skip.has(p.href)) { picked.push(p); skip.add(p.href) }
  }
  return picked.map(link)
}

function getTopicPieces(topic) {
  const all = allPieces()
  const wanted = new Map(topicLists(all)).get(topic) || new Set()
  return all.filter(p => wanted.has(p.href)).map(link)
}

module.exports = { allPieces, getRelated, getTopicPieces }
