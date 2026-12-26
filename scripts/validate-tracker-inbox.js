const fs = require('fs')
const path = require('path')
const { isAllowedHttpsUrl } = require('./tracker-security')

const INBOX = path.join(process.cwd(), 'data', 'trackers', 'inbox')
const SOURCE_HOSTS = ['pib.gov.in', 'www.pib.gov.in', 'ftc.gov', 'www.ftc.gov']
const REQUIRED_REVIEW_STATE = 'needs_editorial_review'

if (!fs.existsSync(INBOX)) {
  console.log('No tracker inbox exists.')
  process.exit(0)
}

for (const name of fs.readdirSync(INBOX)) {
  if (!name.endsWith('.json')) throw new Error('Unexpected non-JSON inbox file: ' + name)
  const file = path.join(INBOX, name)
  const stat = fs.lstatSync(file)
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 64 * 1024) {
    throw new Error('Rejected unsafe or oversized inbox candidate: ' + name)
  }

  const candidate = JSON.parse(fs.readFileSync(file, 'utf8'))
  if (!/^[a-f0-9]{20}\.json$/.test(name) || candidate.id !== name.slice(0, -5)) {
    throw new Error('Candidate filename/id mismatch: ' + name)
  }
  if (!['india-policy', 'accountability'].includes(candidate.category)) {
    throw new Error('Invalid candidate category: ' + name)
  }
  if (candidate.reviewStatus !== REQUIRED_REVIEW_STATE ||
      candidate.publicationStatus !== 'not_published' ||
      candidate.editorialChecks?.editorApproved !== false) {
    throw new Error('Candidate is not safely marked as unpublished and unapproved: ' + name)
  }
  if (!isAllowedHttpsUrl(candidate.sourceUrl, SOURCE_HOSTS)) {
    throw new Error('Candidate source URL is not on an approved official host: ' + name)
  }
  if (typeof candidate.title !== 'string' || candidate.title.length > 700 ||
      typeof candidate.sourceExcerpt !== 'string' || candidate.sourceExcerpt.length > 700) {
    throw new Error('Candidate text fields are invalid or oversized: ' + name)
  }
}

console.log('Tracker inbox candidate validation passed.')
