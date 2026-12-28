const test = require('node:test')
const assert = require('node:assert/strict')
const { filterTrackerEntries } = require('../lib/tracker-filters')

const statuses = [
  'consultation_open',
  'proposed',
  'under_review',
  'enacted',
  'in_force',
  'investigation',
  'enforcement_action',
  'settlement',
  'resolved',
  'disputed',
  'future_status',
  undefined,
]
const entries = statuses.map((status, index) => ({ id: String(index), status }))

test('All records returns every entry without reclassification', () => {
  assert.deepEqual(filterTrackerEntries(entries, 'all'), entries)
})

test('Active contains only explicitly active procedural statuses', () => {
  assert.deepEqual(
    filterTrackerEntries(entries, 'active').map(entry => entry.status),
    statuses.slice(0, 7)
  )
})

test('Completed contains only explicit settlement and resolved statuses', () => {
  assert.deepEqual(
    filterTrackerEntries(entries, 'completed').map(entry => entry.status),
    ['settlement', 'resolved']
  )
})

test('Disputed / other retains disputed and unknown statuses, not completed records', () => {
  assert.deepEqual(
    filterTrackerEntries(entries, 'other').map(entry => entry.status),
    ['disputed', 'future_status', undefined]
  )
})

test('Unknown filter values fail open to the complete record list', () => {
  assert.deepEqual(filterTrackerEntries(entries, 'unexpected'), entries)
})

test('Empty and omitted entry lists are safe', () => {
  assert.deepEqual(filterTrackerEntries([]), [])
  assert.deepEqual(filterTrackerEntries(), [])
})
