import { resolveAudience } from '@/lib/newsletter/audience'

describe('newsletter audience resolution', () => {
  test('honors active status, topic, type, locale, and cadence', () => {
    const subscribers = [
      { id: 'one', status: 'active' },
      { id: 'two', status: 'active' },
      { id: 'three', status: 'unsubscribed' }
    ]
    const preferences = {
      one: {
        topics: ['AI Safety'],
        contentTypes: ['Research'],
        frequency: 'weekly',
        locale: 'en-US'
      },
      two: { topics: ['Web'], frequency: 'weekly' },
      three: { frequency: 'weekly' }
    }
    const event = {
      topic: 'AI Safety',
      contentType: 'Research',
      notificationPolicy: 'Digest',
      updateType: 'Minor',
      locale: 'en-US'
    }

    expect(resolveAudience(subscribers, preferences, event)).toEqual([
      subscribers[0]
    ])
  })
})
