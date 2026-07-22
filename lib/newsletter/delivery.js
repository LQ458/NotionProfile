import crypto from 'crypto'

export function buildDeliveryKey({
  channel = 'email',
  contentId,
  notificationVersion,
  subscriberId
}) {
  if (!subscriberId || !contentId) {
    throw new Error('subscriberId and contentId are required')
  }
  return crypto
    .createHash('sha256')
    .update(
      JSON.stringify([
        subscriberId,
        contentId,
        Number(notificationVersion || 0),
        channel
      ])
    )
    .digest('hex')
}
