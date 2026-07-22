import { generateLocalesSitemap, getUniqueFields } from '@/pages/sitemap.xml'

jest.mock('@/lib/db/SiteDataApi', () => ({
  fetchGlobalAllData: jest.fn()
}))

jest.mock('next-sitemap', () => ({
  getServerSideSitemap: jest.fn()
}))

describe('sitemap.xml route helpers', () => {
  it('preserves locale prefixes while excluding non-discoverable pages', () => {
    const fields = generateLocalesSitemap(
      'https://example.com',
      [
        {
          slug: 'notes/one',
          type: 'Post',
          status: 'Published',
          contentType: 'Note'
        },
        {
          slug: 'search/result',
          type: 'Post',
          status: 'Published'
        },
        {
          slug: 'hidden',
          type: 'Post',
          status: 'Published',
          noIndex: true
        }
      ],
      'en',
      'blog'
    )
    const locations = fields.map(field => field.loc)

    expect(locations).toContain('https://example.com/blog/en/notes')
    expect(locations).toContain('https://example.com/blog/en/notes/one')
    expect(locations).not.toContain('https://example.com/blog/en/articles')
    expect(locations).not.toContain(
      'https://example.com/blog/en/search/result'
    )
    expect(locations).not.toContain('https://example.com/blog/en/hidden')
  })

  it('retains the newest duplicate field', () => {
    expect(
      getUniqueFields([
        { loc: 'https://example.com/post', lastmod: '2026-01-01' },
        { loc: 'https://example.com/post', lastmod: '2026-02-01' }
      ])
    ).toEqual([{ loc: 'https://example.com/post', lastmod: '2026-02-01' }])
  })
})
