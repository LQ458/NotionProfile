import {
  CONTENT_EVENT_TYPES,
  deriveContentEvent,
  resolveEventFrequency
} from '@/lib/newsletter/events'

const current = {
  id: 'post-1',
  status: 'Published',
  contentType: 'Research',
  category: 'AI Safety',
  notificationPolicy: 'Digest',
  notificationVersion: 1,
  updateType: 'Minor'
}

describe('newsletter content events', () => {
  test('creates a production publication event', () => {
    const event = deriveContentEvent(null, current, {
      deploymentEnv: 'production',
      buildSucceeded: true,
      now: '2026-07-22T00:00:00.000Z'
    })

    expect(event.eventType).toBe(CONTENT_EVENT_TYPES.PUBLISHED)
    expect(resolveEventFrequency(event)).toBe('weekly')
  })

  test('does not create events for preview, failed builds, or Off content', () => {
    expect(deriveContentEvent(null, current)).toBeNull()
    expect(
      deriveContentEvent(null, current, {
        deploymentEnv: 'preview',
        isPreview: true
      })
    ).toBeNull()
    expect(
      deriveContentEvent(null, current, {
        deploymentEnv: 'production',
        buildSucceeded: false
      })
    ).toBeNull()
    expect(
      deriveContentEvent(
        null,
        { ...current, notificationPolicy: 'Off' },
        { deploymentEnv: 'production' }
      )
    ).toBeNull()
  })

  test('only promotes versioned major and correction updates', () => {
    const previous = { ...current, notificationVersion: 1 }
    expect(
      deriveContentEvent(previous, {
        ...current,
        notificationVersion: 2,
        updateType: 'Minor'
      })
    ).toBeNull()

    const correction = deriveContentEvent(
      previous,
      {
        ...current,
        notificationVersion: 2,
        updateType: 'Correction'
      },
      { deploymentEnv: 'production' }
    )
    expect(correction.eventType).toBe(CONTENT_EVENT_TYPES.CORRECTED)
    expect(resolveEventFrequency(correction)).toBe('immediate')
  })
})
