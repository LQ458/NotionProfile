import handler, {
  isAllowedTestRecipient,
  isRateLimited,
  isSubscriptionEnabled,
  isValidEmail
} from '@/pages/api/subscribe'

describe('newsletter subscribe API guards', () => {
  test('keeps the public endpoint closed while the newsletter is disabled', async () => {
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    }

    await handler({ method: 'POST' }, res)

    expect(res.status).toHaveBeenCalledWith(503)
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Email subscriptions are not enabled.'
      })
    )
  })

  test('validates email without accepting whitespace or missing domains', () => {
    expect(isValidEmail('reader@example.com')).toBe(true)
    expect(isValidEmail('reader @example.com')).toBe(false)
    expect(isValidEmail('reader@example')).toBe(false)
  })

  test('limits repeated attempts in one window', () => {
    const key = `test-${Date.now()}`
    for (let index = 0; index < 5; index++) {
      expect(isRateLimited(key, 1000 + index)).toBe(false)
    }
    expect(isRateLimited(key, 1006)).toBe(true)
  })

  test('requires an explicit Mailchimp enablement', () => {
    expect(isSubscriptionEnabled({})).toBe(false)
    expect(
      isSubscriptionEnabled({
        NEWSLETTER_ENABLED: true,
        NEWSLETTER_PROVIDER: 'disabled'
      })
    ).toBe(false)
    expect(
      isSubscriptionEnabled({
        NEWSLETTER_ENABLED: true,
        NEWSLETTER_PROVIDER: 'mailchimp'
      })
    ).toBe(true)
  })

  test('uses the test recipient list as an optional pre-launch allowlist', () => {
    expect(isAllowedTestRecipient('reader@example.com', {})).toBe(true)
    expect(
      isAllowedTestRecipient('reader@example.com', {
        NEWSLETTER_TEST_RECIPIENTS: ['internal@example.com']
      })
    ).toBe(false)
    expect(
      isAllowedTestRecipient('internal@example.com', {
        NEWSLETTER_TEST_RECIPIENTS: ['internal@example.com']
      })
    ).toBe(true)
  })
})
