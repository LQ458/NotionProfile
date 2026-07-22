import crypto from 'crypto'

export function createSubscriptionToken() {
  return crypto.randomBytes(32).toString('base64url')
}

export function hashSubscriptionToken(token) {
  if (!token) throw new Error('token is required')
  return crypto.createHash('sha256').update(String(token)).digest('hex')
}

export function tokenExpiresAt(now = new Date(), ttlHours = 48) {
  return new Date(now.getTime() + ttlHours * 60 * 60 * 1000).toISOString()
}

export function isTokenExpired(expiresAt, now = new Date()) {
  const expiry = new Date(expiresAt)
  return Number.isNaN(expiry.getTime()) || expiry <= now
}
