const fs = require('fs')
const path = require('path')

const ROOT = path.join(process.cwd(), 'data', 'trackers')
const files = ['accountability.json', 'india-policy.json']
const allowedStatuses = new Set([
  'consultation_open', 'proposed', 'under_review', 'enacted', 'in_force',
  'investigation', 'enforcement_action', 'settlement', 'resolved', 'disputed'
])

function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
}

for (const name of files) {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, name), 'utf8'))
  if (!Array.isArray(data.entries)) throw new Error(name + ': entries must be an array')

  const ids = new Set()
  for (const entry of data.entries) {
    if (!entry.id || ids.has(entry.id)) throw new Error(name + ': missing or duplicate entry id')
    ids.add(entry.id)
    if (!entry.title || !entry.authority || !entry.summary || !entry.legalStatus) {
      throw new Error(name + ': required editorial fields missing for ' + entry.id)
    }
    if (!allowedStatuses.has(entry.status)) throw new Error(name + ': invalid status for ' + entry.id)
    if (!validDate(entry.lastVerifiedAt)) throw new Error(name + ': lastVerifiedAt must be YYYY-MM-DD for ' + entry.id)
    if (entry.deadline && !validDate(entry.deadline)) throw new Error(name + ': invalid deadline for ' + entry.id)
    let source
    try { source = new URL(entry.sourceUrl) } catch { throw new Error(name + ': invalid source URL for ' + entry.id) }
    if (source.protocol !== 'https:' || entry.sourceType !== 'primary') {
      throw new Error(name + ': published tracker entries require an HTTPS primary source for ' + entry.id)
    }
  }
}

console.log('Tracker data validation passed.')
