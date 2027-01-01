// Rules an article must pass before the publisher workflow may put it live without the owner.
// Anything that fails is not lost: the pull request simply waits for the owner.
const matter = require('gray-matter')

const ARTICLE_PATH = /^posts\/(?:(deep-dives|editorials|reviews)\/)?[a-z0-9][a-z0-9-]*\.md$/
const IMAGE_PATH = /^public\/images\/[A-Za-z0-9][A-Za-z0-9 _-]*\.(png|jpe?g|webp)$/
const TOPICS = ['models', 'tools', 'business', 'policy']
const MAX_FILES = 20
const MAX_ARTICLE_BYTES = 200 * 1024
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const MIN_WORDS = { blog: 600, 'deep-dives': 600, reviews: 600, editorials: 400 }

const DECLARATIONS = [
  'This is original work, written in my own words and not copied from anywhere',
  'A person has checked every factual claim against its source',
  'Nothing claims testing, quotes or results that did not happen',
  'Any sponsorship, free access or conflict of interest is disclosed in the article',
]

function kindOf(filePath) {
  const match = ARTICLE_PATH.exec(filePath)
  return match ? match[1] || 'blog' : null
}

const dateKey = value => {
  const time = value instanceof Date ? value : new Date(String(value || ''))
  return Number.isNaN(time.getTime()) ? '' : time.toISOString().slice(0, 10)
}

// Only plain YAML front matter. "---js" would run code while the site builds.
function parseArticle(text) {
  if (!/^---\r?\n/.test(text)) return null
  try {
    // Passing options stops gray-matter reusing a cached, half-parsed result.
    return matter(text, {})
  } catch {
    return null
  }
}

function checkDeclarations(body) {
  const text = String(body || '')
  return DECLARATIONS
    .filter(line => !text.split(/\r?\n/).some(row => /^\s*[-*] \[[xX]\] /.test(row) && row.includes(line)))
    .map(line => `Tick this box in the pull request description: "${line}".`)
}

function checkImage(filePath, status, buffer) {
  const problems = []
  if (status !== 'added') problems.push(`${filePath}: existing images cannot be replaced. Upload it under a new name.`)
  if (buffer.length > MAX_IMAGE_BYTES) problems.push(`${filePath}: image is larger than 5 MB.`)
  const png = buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  const jpg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  const webp = buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP'
  if (!(png || jpg || webp)) problems.push(`${filePath}: the file is not a real PNG, JPG or WebP image.`)
  return problems
}

/**
 * previous is the text of the same file on the live branch, or null for a new article.
 * others is every other live article: [{ path, text }].
 */
function checkArticle(filePath, text, { previous = null, others = [], now = Date.now() } = {}) {
  const kind = kindOf(filePath)
  const fail = message => `${filePath}: ${message}`
  if (Buffer.byteLength(text) > MAX_ARTICLE_BYTES) return [fail('file is larger than 200 KB.')]
  const parsed = parseArticle(text)
  if (!parsed) return [fail('must start with a "---" line, followed by valid title and date details.')]

  const { data, content } = parsed
  const problems = []
  const need = fields => {
    for (const field of fields) {
      if (data[field] === undefined || String(data[field]).trim() === '') problems.push(fail(`add "${field}" at the top of the article.`))
    }
  }

  const header = text.slice(0, text.length - content.length)
  if (header.includes('<')) problems.push(fail('remove the "<" character from the details at the top.'))

  need(['title', 'date', 'author', 'excerpt'])
  if (kind !== 'editorials') need(['seoTitle', 'seoDescription', 'dateModified'])
  if (kind === 'reviews') need(['productType', 'method'])
  if (kind === 'deep-dives' && typeof data.premium !== 'boolean') problems.push(fail('set "premium" to true or false.'))
  if (kind === 'editorials' && !['published', 'draft'].includes(data.status)) {
    problems.push(fail('set status to "published" or "draft". Other words would still show on the website.'))
  }
  if (kind !== 'editorials' && data.status !== undefined) {
    problems.push(fail('remove "status". Only editorials use it, and it would not hide this article.'))
  }
  if (kind !== 'editorials' && !TOPICS.includes(data.topic) && previous === null) {
    problems.push(fail(`set "topic" to one of: ${TOPICS.join(', ')}.`))
  }

  const date = dateKey(data.date)
  if (data.date && !date) problems.push(fail('date must look like 2027-01-31.'))
  if (date && Date.parse(date) > now + 24 * 60 * 60 * 1000) problems.push(fail('date is in the future. Articles go live at once.'))
  if (previous !== null) {
    const old = parseArticle(previous)
    if (old && dateKey(old.data.date) !== date) problems.push(fail('keep the original "date". Use "dateModified" for an update.'))
    if (old && old.data.status === 'published' && data.status !== 'published') {
      problems.push(fail('taking a published editorial down needs the owner.'))
    }
  }

  const words = content.split(/\s+/).filter(Boolean).length
  if (words < MIN_WORDS[kind]) problems.push(fail(`has ${words} words; the minimum is ${MIN_WORDS[kind]}.`))
  if (kind !== 'editorials' && !/^#{2,3}\s.*(source|reference|method)/im.test(content) && !/\]\(https?:\/\//.test(content)) {
    problems.push(fail('add a "Sources" section with links.'))
  }
  if (/lorem ipsum|\bTODO\b|\bTKTK\b|\[(insert|add|placeholder)\b/i.test(content)) problems.push(fail('remove the placeholder text.'))

  if (data.image) {
    if (!String(data.image).startsWith('/images/')) problems.push(fail('"image" must be an uploaded file that starts with /images/.'))
    need(['imageAlt'])
  }
  if (/!\[[^\]]*\]\(\s*(?!\/images\/)[^)]/.test(content)) problems.push(fail('pictures inside the article must be uploaded to /images/.'))

  // Copy check against our own archive only. It cannot detect copying from other websites.
  const paragraphs = value => value.split(/\r?\n\s*\r?\n/).map(p => p.replace(/\s+/g, ' ').trim().toLowerCase()).filter(p => p.split(' ').length >= 40)
  const mine = new Set(paragraphs(content))
  const title = String(data.title || '').trim().toLowerCase()
  for (const other of others) {
    const live = parseArticle(other.text)
    if (!live || other.path === filePath) continue
    if (title && String(live.data.title || '').trim().toLowerCase() === title) problems.push(fail(`has the same title as ${other.path}.`))
    if (paragraphs(live.content).some(p => mine.has(p))) problems.push(fail(`repeats a paragraph from ${other.path}.`))
    const newlyPublished = kind === 'editorials' && data.status === 'published' && previous === null
    if (newlyPublished && kindOf(other.path) === 'editorials' && live.data.status === 'published' &&
        dateKey(live.data.date).slice(0, 7) === date.slice(0, 7)) {
      problems.push(fail(`there is already an editorial for ${date.slice(0, 7)} (${other.path}). A second one would email subscribers again.`))
    }
  }

  return problems
}

module.exports = { ARTICLE_PATH, IMAGE_PATH, TOPICS, MAX_FILES, DECLARATIONS, kindOf, parseArticle, checkDeclarations, checkImage, checkArticle }
