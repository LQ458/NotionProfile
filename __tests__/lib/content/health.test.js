import { getEvergreenNeedsReview } from '@/lib/content/health'

const post = (id, overrides = {}) => ({
  id,
  type: 'Post',
  status: 'Published',
  publishDate: 0,
  evergreen: true,
  ...overrides
})

describe('getEvergreenNeedsReview', () => {
  test('finds published evergreen posts with missing or stale verification', () => {
    const pages = [
      post('fresh', {
        publishDate: 40,
        lastVerified: '2026-07-01'
      }),
      post('missing', {
        publishDate: 30,
        lastVerified: null
      }),
      post('stale', {
        publishDate: 20,
        lastVerified: '2025-12-01'
      }),
      post('not-evergreen', {
        publishDate: 10,
        evergreen: false,
        lastVerified: '2025-01-01'
      }),
      post('draft', {
        status: 'Draft',
        lastVerified: '2025-01-01'
      })
    ]

    expect(
      getEvergreenNeedsReview(pages, {
        now: '2026-07-22T00:00:00Z',
        reviewDays: 180
      }).map(page => page.id)
    ).toEqual(['missing', 'stale'])
  })

  test('accepts a custom age and omitted input', () => {
    const pages = [
      post('review', { lastVerified: '2026-06-01' }),
      post('keep', { lastVerified: '2026-07-01' })
    ]

    expect(
      getEvergreenNeedsReview(pages, {
        now: new Date('2026-07-22T00:00:00Z'),
        maxAgeDays: 30
      }).map(page => page.id)
    ).toEqual(['review'])
    expect(getEvergreenNeedsReview()).toEqual([])
  })
})
