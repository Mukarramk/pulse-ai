function canClaimDelivery(status) {
  return status === 'queued' || status === 'failed'
}

function shouldSkipUnconfirmedSubscriber(subscriber) {
  return !subscriber
}

// Only a confirmed provider rejection (or a failure before the provider call)
// is safe to retry. Once a provider call may have been accepted, keep "sending".
function classifyProviderOutcome({ providerCallStarted, providerAccepted, providerRejected, messageId }) {
  if (!providerCallStarted) return 'failed'
  if (providerRejected) return 'failed'
  if (providerAccepted && messageId) return 'sent'
  return 'sending'
}

module.exports = { canClaimDelivery, shouldSkipUnconfirmedSubscriber, classifyProviderOutcome }
