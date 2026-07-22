const asBoolean = value => String(value || '').toLowerCase() === 'true'

module.exports = {
  NEWSLETTER_ENABLED: asBoolean(process.env.NEWSLETTER_ENABLED),
  NEWSLETTER_PROVIDER: process.env.NEWSLETTER_PROVIDER || 'disabled',
  NEWSLETTER_DEFAULT_FREQUENCY:
    process.env.NEWSLETTER_DEFAULT_FREQUENCY || 'weekly',
  NEWSLETTER_TOKEN_TTL_HOURS: Number(
    process.env.NEWSLETTER_TOKEN_TTL_HOURS || 48
  ),
  NEWSLETTER_JOB_SECRET: process.env.NEWSLETTER_JOB_SECRET || '',
  NEWSLETTER_TEST_RECIPIENTS: String(
    process.env.NEWSLETTER_TEST_RECIPIENTS || ''
  )
    .split(',')
    .map(value => value.trim().toLowerCase())
    .filter(Boolean)
}
