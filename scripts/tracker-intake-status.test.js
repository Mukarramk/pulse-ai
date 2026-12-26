const test = require('node:test')
const assert = require('node:assert/strict')
const { assertCompleteDiscovery } = require('./tracker-intake-status')

test('accepts a complete scan when all configured feeds succeed', () => {
  assert.equal(assertCompleteDiscovery({ configuredSources: 3, failedSources: 0 }), true)
})

test('rejects a scan when any configured feed fails', () => {
  assert.throws(
    () => assertCompleteDiscovery({ configuredSources: 3, failedSources: 1 }),
    /potentially incomplete discovery run/
  )
})

test('rejects an empty source configuration', () => {
  assert.throws(
    () => assertCompleteDiscovery({ configuredSources: 0, failedSources: 0 }),
    /no configured source feeds/
  )
})

test('rejects invalid source failure counts', () => {
  assert.throws(
    () => assertCompleteDiscovery({ configuredSources: 2, failedSources: 3 }),
    /failure count is invalid/
  )
})
