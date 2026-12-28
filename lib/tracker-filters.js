const ACTIVE_STATUSES = new Set([
  'consultation_open',
  'proposed',
  'under_review',
  'enacted',
  'in_force',
  'investigation',
  'enforcement_action',
])

const COMPLETED_STATUSES = new Set(['settlement', 'resolved'])

function isActive(entry) {
  return ACTIVE_STATUSES.has(entry.status)
}

function isCompleted(entry) {
  return COMPLETED_STATUSES.has(entry.status)
}

function isOther(entry) {
  return !isActive(entry) && !isCompleted(entry)
}

function filterTrackerEntries(entries = [], filter = 'all') {
  if (filter === 'active') return entries.filter(isActive)
  if (filter === 'completed') return entries.filter(isCompleted)
  if (filter === 'other') return entries.filter(isOther)
  return entries
}

module.exports = { filterTrackerEntries }
