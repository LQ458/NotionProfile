import { buildDeliveryKey } from '@/lib/newsletter/delivery'
import {
  createSubscriptionToken,
  hashSubscriptionToken,
  isTokenExpired,
  tokenExpiresAt
} from '@/lib/newsletter/tokens'

describe('newsletter delivery and tokens', () => {
  test('builds deterministic versioned delivery keys', () => {
    const input = {
      subscriberId: 'subscriber-1',
      contentId: 'post-1',
      notificationVersion: 2,
      channel: 'email'
    }
    expect(buildDeliveryKey(input)).toBe(buildDeliveryKey(input))
    expect(buildDeliveryKey({ ...input, notificationVersion: 3 })).not.toBe(
      buildDeliveryKey(input)
    )
  })

  test('creates opaque stored-as-hash tokens with expiry', () => {
    const token = createSubscriptionToken()
    expect(token).toHaveLength(43)
    expect(hashSubscriptionToken(token)).not.toContain(token)

    const now = new Date('2026-07-22T00:00:00.000Z')
    const expiresAt = tokenExpiresAt(now, 48)
    expect(isTokenExpired(expiresAt, now)).toBe(false)
    expect(
      isTokenExpired(expiresAt, new Date('2026-07-25T00:00:00.000Z'))
    ).toBe(true)
  })
})
