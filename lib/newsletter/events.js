export const CONTENT_EVENT_TYPES = Object.freeze({
  CORRECTED: 'content_corrected',
  MAJOR_UPDATED: 'content_major_updated',
  PUBLISHED: 'content_published',
  PROJECT_RELEASED: 'project_released'
})

export function deriveContentEvent(previous, current, context = {}) {
  if (!current?.id || current.status !== 'Published') return null
  if (!isProductionPublication(context)) return null
  if (current.notificationPolicy === 'Off') return null

  const version = Number(current.notificationVersion || 0)
  const previousVersion = Number(previous?.notificationVersion || 0)
  const newlyPublished = !previous || previous.status !== 'Published'
  let eventType = null

  if (newlyPublished) {
    eventType = CONTENT_EVENT_TYPES.PUBLISHED
  } else if (version > previousVersion) {
    if (['Correction', 'Security'].includes(current.updateType)) {
      eventType = CONTENT_EVENT_TYPES.CORRECTED
    } else if (
      current.contentType === 'Project' &&
      current.updateType === 'Major'
    ) {
      eventType = CONTENT_EVENT_TYPES.PROJECT_RELEASED
    } else if (current.updateType === 'Major') {
      eventType = CONTENT_EVENT_TYPES.MAJOR_UPDATED
    }
  }

  if (!eventType) return null

  return {
    eventType,
    contentId: current.id,
    contentType: current.contentType || 'Article',
    notificationVersion: version,
    notificationPolicy: current.notificationPolicy,
    updateType: current.updateType || 'Minor',
    topic: current.category || null,
    locale: current.lang || context.locale || null,
    notifyAt: current.notifyAt || null,
    createdAt: context.now || new Date().toISOString()
  }
}

export function resolveEventFrequency(event) {
  if (!event) return null
  if (event.notificationPolicy === 'Immediate') return 'immediate'
  if (['Correction', 'Security'].includes(event.updateType)) return 'immediate'
  if (event.contentType === 'Changelog') return 'monthly'
  return 'weekly'
}

function isProductionPublication(context) {
  if (context.deploymentEnv !== 'production') return false
  if (context.buildSucceeded === false) return false
  if (context.isPreview) return false
  return true
}
