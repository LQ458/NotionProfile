jest.mock('notion-utils', () => ({
  getTextContent: value => {
    if (!Array.isArray(value)) return value || ''
    return value.map(item => (Array.isArray(item) ? item[0] : item)).join('')
  },
  getDateValue: value => {
    if (!Array.isArray(value)) return null
    if (value[0] === 'd') return value[1]
    for (const item of value) {
      if (Array.isArray(item) && item[0] === 'd') return item[1]
    }
    return null
  }
}))

jest.mock('@/lib/db/notion/getNotionAPI', () => ({
  __esModule: true,
  default: { getUsers: () => Promise.resolve({}) }
}))

import getPageProperties from '@/lib/db/notion/getPageProperties'

describe('getPageProperties content metadata integration', () => {
  test('normalizes mapped optional fields before returning a page', async () => {
    const schema = {
      type: { name: 'type', type: 'select' },
      status: { name: 'status', type: 'select' },
      title: { name: 'title', type: 'title' },
      slug: { name: 'slug', type: 'text' },
      tags: { name: 'tags', type: 'multi_select' },
      contentType: { name: 'ContentType', type: 'select' },
      featured: { name: 'Featured', type: 'checkbox' },
      lastVerified: { name: 'LastVerified', type: 'date' },
      redirectFrom: { name: 'RedirectFrom', type: 'text' }
    }
    const value = {
      properties: {
        type: [['Post']],
        status: [['Published']],
        title: [['A legacy post']],
        slug: [['legacy-post']],
        tags: [['Recommend,Testing']],
        contentType: [['TIL']],
        featured: [['No']],
        lastVerified: [['d', { start_date: '2026-07-20' }]],
        redirectFrom: [['/old-post,/older-post']]
      },
      created_time: Date.parse('2026-07-01T00:00:00Z'),
      last_edited_time: Date.parse('2026-07-21T00:00:00Z'),
      format: {}
    }

    const page = await getPageProperties('page-id', value, schema, null, [])

    expect(page).toMatchObject({
      id: 'page-id',
      type: 'Post',
      status: 'Published',
      slug: 'legacy-post',
      contentType: 'Note',
      featured: true,
      lastVerified: '2026-07-20',
      notificationPolicy: 'Off',
      notificationVersion: 0,
      updateType: 'Minor',
      redirectFrom: ['/old-post', '/older-post']
    })
    expect(page.tags).toEqual(['Recommend', 'Testing'])
    expect(page.ContentType).toEqual(['TIL'])
  })
})
