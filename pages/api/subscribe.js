import subscribeToMailchimpApi from '@/lib/plugins/mailchimp'
import NEWSLETTER_CONFIG from '@/conf/newsletter.config'

const attempts = new Map()
const WINDOW_MS = 60 * 1000
const MAX_ATTEMPTS = 5

/**
 * 接受邮件订阅
 * @param {*} req
 * @param {*} res
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ status: 'error', message: 'Method not allowed' })
    return
  }

  if (!isSubscriptionEnabled(NEWSLETTER_CONFIG)) {
    res.status(503).json({
      status: 'error',
      message: 'Email subscriptions are not enabled.'
    })
    return
  }

  const ip = getRequestIp(req)
  if (isRateLimited(ip)) {
    res
      .status(429)
      .json({ status: 'error', message: 'Please try again later.' })
    return
  }

  const { email, firstName = '', lastName = '', website = '' } = req.body || {}
  if (website) {
    res.status(202).json(genericAcceptedResponse())
    return
  }
  if (!isValidEmail(email)) {
    res
      .status(400)
      .json({ status: 'error', message: 'Enter a valid email address.' })
    return
  }

  const normalizedEmail = email.trim().toLowerCase()
  if (!isAllowedTestRecipient(normalizedEmail, NEWSLETTER_CONFIG)) {
    res.status(202).json(genericAcceptedResponse())
    return
  }

  try {
    const response = await subscribeToMailchimpApi({
      email: normalizedEmail,
      first_name: String(firstName).slice(0, 100),
      last_name: String(lastName).slice(0, 100)
    })
    if (!response.ok) {
      const providerError = await response.text()
      console.warn(
        '[newsletter] Mailchimp rejected subscription',
        response.status,
        providerError
      )
    }
    res.status(202).json(genericAcceptedResponse())
  } catch (error) {
    console.error('[newsletter] subscription failed', error.message)
    res.status(503).json({
      status: 'error',
      message: 'Subscription is temporarily unavailable.'
    })
  }
}

function genericAcceptedResponse() {
  return {
    status: 'pending',
    message:
      'If the address can be subscribed, a confirmation email will arrive shortly.'
  }
}

function getRequestIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  return String(
    Array.isArray(forwarded)
      ? forwarded[0]
      : forwarded || req.socket?.remoteAddress || 'unknown'
  )
    .split(',')[0]
    .trim()
}

function isRateLimited(key, now = Date.now()) {
  const recent = (attempts.get(key) || []).filter(
    time => now - time < WINDOW_MS
  )
  recent.push(now)
  attempts.set(key, recent)
  return recent.length > MAX_ATTEMPTS
}

function isValidEmail(value) {
  if (typeof value !== 'string' || value.length > 254) return false
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

function isSubscriptionEnabled(config = {}) {
  return (
    config.NEWSLETTER_ENABLED === true &&
    String(config.NEWSLETTER_PROVIDER).toLowerCase() === 'mailchimp'
  )
}

function isAllowedTestRecipient(email, config = {}) {
  const recipients = config.NEWSLETTER_TEST_RECIPIENTS || []
  return recipients.length === 0 || recipients.includes(email)
}

export {
  genericAcceptedResponse,
  isAllowedTestRecipient,
  isRateLimited,
  isSubscriptionEnabled,
  isValidEmail
}
