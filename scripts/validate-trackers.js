const fs = require('fs')
const path = require('path')
const { isAllowedHttpsUrl, isStrictDate } = require('./tracker-security')

const ROOT = path.join(process.cwd(), 'data', 'trackers')
const files = ['accountability.json', 'india-policy.json']
const primaryHosts = require('../data/tracker-primary-hosts.json')
const allowedStatuses = new Set([
  'consultation_open', 'proposed', 'under_review', 'enacted', 'in_force',
  'investigation', 'enforcement_action', 'settlement', 'resolved', 'disputed'
])

for (const name of files) {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, name), 'utf8'))
  if (!Array.isArray(data.entries)) throw new Error(name + ': entries must be an array')

  const ids = new Set()
  for (const entry of data.entries) {
    if (typeof entry.id !== 'string' || !/^[a-z0-9][a-z0-9-]{2,99}$/.test(entry.id) || ids.has(entry.id)) {
      throw new Error(name + ': missing, malformed or duplicate entry id')
    }
    ids.add(entry.id)
    if (typeof entry.title !== 'string' || !entry.title.trim() ||
        typeof entry.authority !== 'string' || !entry.authority.trim() ||
        typeof entry.summary !== 'string' || !entry.summary.trim() ||
        typeof entry.legalStatus !== 'string' || !entry.legalStatus.trim()) {
      throw new Error(name + ': required editorial fields missing for ' + entry.id)
    }
    if (!allowedStatuses.has(entry.status)) throw new Error(name + ': invalid status for ' + entry.id)
    if (!isStrictDate(entry.lastVerifiedAt)) throw new Error(name + ': lastVerifiedAt must be a real YYYY-MM-DD date for ' + entry.id)
    if (entry.deadline && !isStrictDate(entry.deadline)) throw new Error(name + ': invalid deadline for ' + entry.id)
    if (entry.announcedAt && !isStrictDate(entry.announcedAt)) throw new Error(name + ': invalid announcedAt for ' + entry.id)
    if (!isAllowedHttpsUrl(entry.sourceUrl, primaryHosts) || entry.sourceType !== 'primary') {
      throw new Error(name + ': published tracker entries require an HTTPS source on the approved primary-host allow-list for ' + entry.id)
    }
    if (entry.updates !== undefined) {
      if (!Array.isArray(entry.updates)) throw new Error(name + ': updates must be an array for ' + entry.id)
      for (const update of entry.updates) {
        if (!isStrictDate(update.date) || typeof update.label !== 'string' || typeof update.detail !== 'string') {
          throw new Error(name + ': malformed update history for ' + entry.id)
        }
      }
    }
  }
}

console.log('Tracker data validation passed.')
