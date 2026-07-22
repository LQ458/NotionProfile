import CONTENT_CONFIG from '@/conf/content.config'
import { normalizeContentMetadata } from './normalize'
import { getPublishedPosts } from './selectors'

const DAY_IN_MS = 24 * 60 * 60 * 1000

export function getEvergreenNeedsReview(pages = [], options = {}) {
  const { now, reviewDays } = normalizeOptions(options)
  const cutoff = now - reviewDays * DAY_IN_MS

  return getPublishedPosts(pages).filter(page => {
    const metadata = normalizeContentMetadata(page)
    if (!metadata.evergreen) return false
    const lastVerified = toTimestamp(metadata.lastVerified)
    return lastVerified === null || lastVerified <= cutoff
  })
}

function normalizeOptions(options) {
  if (options instanceof Date || typeof options === 'string') {
    return {
      now: toTimestamp(options) ?? Date.now(),
      reviewDays: CONTENT_CONFIG.EVERGREEN_REVIEW_DAYS
    }
  }

  if (typeof options === 'number') {
    if (options > 10000) {
      return {
        now: toTimestamp(options) ?? Date.now(),
        reviewDays: CONTENT_CONFIG.EVERGREEN_REVIEW_DAYS
      }
    }
    return {
      now: Date.now(),
      reviewDays: positiveNumber(options, CONTENT_CONFIG.EVERGREEN_REVIEW_DAYS)
    }
  }

  const settings = options && typeof options === 'object' ? options : {}
  return {
    now: toTimestamp(settings.now) ?? Date.now(),
    reviewDays: positiveNumber(
      settings.reviewDays ?? settings.maxAgeDays,
      CONTENT_CONFIG.EVERGREEN_REVIEW_DAYS
    )
  }
}

function positiveNumber(value, fallback) {
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : fallback
}

function toTimestamp(value) {
  if (value === null || value === undefined || value === '') return null
  if (value instanceof Date) {
    const timestamp = value.getTime()
    return Number.isNaN(timestamp) ? null : timestamp
  }
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  const timestamp = Date.parse(String(value))
  return Number.isNaN(timestamp) ? null : timestamp
}
