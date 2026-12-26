function assertCompleteDiscovery({ configuredSources, failedSources }) {
  if (!Number.isInteger(configuredSources) || configuredSources < 1) {
    throw new Error('Tracker discovery has no configured source feeds; refusing to report success.')
  }
  if (!Number.isInteger(failedSources) || failedSources < 0 || failedSources > configuredSources) {
    throw new Error('Tracker discovery source failure count is invalid.')
  }
  if (failedSources > 0) {
    throw new Error('One or more configured source feeds failed; refusing to report a potentially incomplete discovery run.')
  }
  return true
}

module.exports = { assertCompleteDiscovery }
