import {
  CONTENT_TYPES,
  normalizeContentMetadata
} from '@/lib/content/normalize'

describe('normalizeContentMetadata', () => {
  test('adds safe defaults without changing legacy routing or list fields', () => {
    const tags = ['JavaScript', 'Testing']
    const page = {
      id: 'legacy-post',
      type: 'Post',
      status: 'Published',
      slug: 'legacy-post',
      tags,
      audience: ['Developers', 'Operators']
    }

    const normalized = normalizeContentMetadata(page)

    expect(normalized).toMatchObject({
      id: 'legacy-post',
      type: 'Post',
      status: 'Published',
      slug: 'legacy-post',
      contentType: 'Article',
      featured: false,
      evergreen: false,
      notificationPolicy: 'Off',
      notificationVersion: 0,
      updateType: 'Minor',
      noIndex: false
    })
    expect(normalized.tags).toBe(tags)
    expect(normalized.audience).toEqual(['Developers', 'Operators'])
    expect(normalized.techVersions).toEqual([])
    expect(normalized.relatedProjects).toEqual([])
    expect(normalized.redirectFrom).toEqual([])
  })

  test('normalizes Notion text, list, date, and checkbox forms', () => {
    const page = normalizeContentMetadata({
      type: 'Post',
      ContentType: { type: 'select', select: { name: 'til' } },
      Series: {
        rich_text: [
          { plain_text: 'Kernel ' },
          { text: { content: 'internals' } }
        ]
      },
      Featured: { checkbox: true },
      Evergreen: [['Yes']],
      LastVerified: { date: { start: '2026-07-20' } },
      TechVersions: {
        multi_select: [{ name: 'Linux 6.8' }, { name: 'Node 22' }]
      },
      NotificationPolicy: ['MajorOnly'],
      UpdateType: { select: { name: 'Major' } },
      NotificationVersion: 3,
      NotifyAt: {
        start_date: '2026-07-22',
        start_time: '09:30'
      },
      RelatedProjects: { relation: [{ id: 'project-a' }, { id: 'project-b' }] },
      NoIndex: { checkbox: '1' },
      RedirectFrom: '/old-path, /older-path\n/oldest-path'
    })

    expect(page).toMatchObject({
      contentType: 'Note',
      series: 'Kernel internals',
      featured: true,
      evergreen: true,
      lastVerified: '2026-07-20',
      techVersions: ['Linux 6.8', 'Node 22'],
      notificationPolicy: 'MajorOnly',
      updateType: 'Major',
      notificationVersion: 3,
      notifyAt: '2026-07-22T09:30',
      relatedProjects: ['project-a', 'project-b'],
      noIndex: true,
      redirectFrom: ['/old-path', '/older-path', '/oldest-path']
    })
  })

  test.each(['Recommend', '推荐', 'recommend'])(
    'uses the %s tag when Featured is absent',
    tag => {
      expect(normalizeContentMetadata({ tags: [tag] }).featured).toBe(true)
    }
  )

  test('keeps the legacy tag fallback when Featured is unchecked', () => {
    const normalized = normalizeContentMetadata({
      tags: ['Recommend'],
      Featured: { checkbox: false }
    })

    expect(normalized.featured).toBe(true)
  })

  test('accepts modern nested properties and handles empty input', () => {
    const nested = normalizeContentMetadata({
      type: 'Post',
      properties: {
        'Content Type': { select: { name: 'guide' } },
        'No Index': { checkbox: true }
      }
    })

    expect(nested.contentType).toBe('Guide')
    expect(nested.noIndex).toBe(true)
    expect(normalizeContentMetadata()).toMatchObject({
      contentType: '',
      featured: false,
      evergreen: false,
      notificationPolicy: 'Off',
      notificationVersion: 0,
      updateType: 'Minor',
      noIndex: false
    })
  })

  test('exports the supported immutable content type vocabulary', () => {
    expect(CONTENT_TYPES).toEqual([
      'Article',
      'Guide',
      'Note',
      'Postmortem',
      'Research',
      'Project',
      'Changelog',
      'Opinion'
    ])
    expect(Object.isFrozen(CONTENT_TYPES)).toBe(true)
  })
})
