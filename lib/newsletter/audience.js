import { resolveEventFrequency } from './events'

export function subscriberMatchesEvent(subscriber, preference = {}, event) {
  if (!subscriber || subscriber.status !== 'active' || !event) return false
  if (!matchesList(preference.topics, event.topic)) return false
  if (!matchesList(preference.contentTypes, event.contentType)) return false
  if (preference.locale && event.locale && preference.locale !== event.locale) {
    return false
  }

  const cadence = resolveEventFrequency(event)
  const frequency = preference.frequency || 'weekly'
  if (cadence === 'immediate') return frequency === 'immediate'
  if (cadence === 'weekly') return ['weekly', 'immediate'].includes(frequency)
  return ['monthly', 'weekly', 'immediate'].includes(frequency)
}

export function resolveAudience(subscribers, preferencesBySubscriber, event) {
  return (subscribers || []).filter(subscriber =>
    subscriberMatchesEvent(
      subscriber,
      preferencesBySubscriber?.[subscriber.id] || {},
      event
    )
  )
}

function matchesList(values, candidate) {
  if (!Array.isArray(values) || values.length === 0) return true
  return Boolean(candidate) && values.includes(candidate)
}
