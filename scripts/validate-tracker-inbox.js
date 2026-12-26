const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { isAllowedHttpsUrl, isIsoDateTime, canonicalUrl } = require('./tracker-security')

const ROOT = path.join(process.cwd(), 'data')
const INBOX = process.env.TRACKER_INBOX_DIR || path.join(ROOT, 'trackers', 'inbox')
const MANIFEST = process.env.TRACKER_MANIFEST_PATH || path.join(ROOT, 'tracker-intake-manifest.json')
const SOURCE_HOSTS = require('../data/tracker-primary-hosts.json')
const REQUIRED_REVIEW_STATE = 'needs_editorial_review'
const MAX_CANDIDATE_BYTES = 64 * 1024

function readRegularJson(file, maxBytes, label) {
  const stat = fs.lstatSync(file)
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > maxBytes) {
    throw new Error('Rejected unsafe, non-regular or oversized ' + label)
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

if (!fs.existsSync(MANIFEST)) throw new Error('Tracker intake manifest is missing.')
const manifest = readRegularJson(MANIFEST, 4096, 'intake manifest')
if (manifest.schemaVersion !== 1 ||
    !Number.isInteger(manifest.candidateCount) ||
    manifest.candidateCount < 0 ||
    !isIsoDateTime(manifest.generatedAt)) {
  throw new Error('Tracker intake manifest has an invalid schema or timestamp.')
}

if (!fs.existsSync(INBOX)) fs.mkdirSync(INBOX, { recursive: true })
const inboxStat = fs.lstatSync(INBOX)
if (!inboxStat.isDirectory() || inboxStat.isSymbolicLink()) throw new Error('Tracker inbox path must be a real directory.')
const names = fs.readdirSync(INBOX)
if (names.some(name => !/^[a-f0-9]{20}\.json$/.test(name))) {
  throw new Error('Inbox contains a filename outside the expected candidate format.')
}
if (names.length !== manifest.candidateCount) {
  throw new Error('Candidate count does not match the discovery manifest.')
}

for (const name of names) {
  const file = path.join(INBOX, name)
  const candidate = readRegularJson(file, MAX_CANDIDATE_BYTES, 'candidate: ' + name)
  if (candidate.id !== name.slice(0, -5)) throw new Error('Candidate filename/id mismatch: ' + name)
  if (!['india-policy', 'accountability'].includes(candidate.category)) {
    throw new Error('Invalid candidate category: ' + name)
  }
  if (typeof candidate.title !== 'string' || !candidate.title.trim() || candidate.title.length > 700 ||
      typeof candidate.publisher !== 'string' || !candidate.publisher.trim() || candidate.publisher.length > 200 ||
      typeof candidate.sourceExcerpt !== 'string' || candidate.sourceExcerpt.length > 700 ||
      typeof candidate.automationNote !== 'string' || !candidate.automationNote.trim()) {
    throw new Error('Candidate text or provenance fields are invalid: ' + name)
  }
  if (candidate.sourceType !== 'official-source-feed' ||
      candidate.reviewStatus !== REQUIRED_REVIEW_STATE ||
      candidate.publicationStatus !== 'not_published' ||
      !candidate.editorialChecks ||
      candidate.editorialChecks.editorApproved !== false) {
    throw new Error('Candidate is not safely marked as an unapproved, unpublished feed candidate: ' + name)
  }
  if (!isAllowedHttpsUrl(candidate.sourceUrl, SOURCE_HOSTS)) {
    throw new Error('Candidate source URL is not on the shared approved primary-host list: ' + name)
  }
  const expectedId = crypto.createHash('sha256').update(canonicalUrl(candidate.sourceUrl)).digest('hex').slice(0, 20)
  if (candidate.id !== expectedId) {
    throw new Error('Candidate ID does not match the canonical source URL: ' + name)
  }
  if (candidate.sourcePublishedAt !== null && !isIsoDateTime(candidate.sourcePublishedAt)) {
    throw new Error('Candidate publication timestamp is invalid: ' + name)
  }
}

console.log('Tracker inbox candidate validation passed. Candidates:', names.length)
