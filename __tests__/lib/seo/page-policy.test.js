import {
  DEFAULT_TAG_INDEX_THRESHOLD,
  getPagePolicy,
  getStructuredDataType,
  hasNoIndexFlag
} from '@/lib/seo/page-policy'

describe('page SEO policy', () => {
  test.each([
    ['/search', '/search?q=notion'],
    ['/404', '/404'],
    ['/[prefix]', '/subscribe-confirm'],
    ['/[prefix]', '/newsletter/preferences'],
    ['/[prefix]', '/unsubscribe']
  ])('noindexes protected route %s', (route, asPath) => {
    expect(getPagePolicy({}, { route, asPath }).noIndex).toBe(true)
  })

  it('honors normalized page noIndex fields without requiring them', () => {
    expect(hasNoIndexFlag({ noIndex: true })).toBe(true)
    expect(hasNoIndexFlag({ ext: { noIndex: 'true' } })).toBe(true)
    expect(hasNoIndexFlag({ title: 'Legacy page' })).toBe(false)
    expect(
      getPagePolicy(
        { post: { slug: 'private', noIndex: true } },
        { route: '/[prefix]', asPath: '/private' }
      ).index
    ).toBe(false)
  })

  it('indexes primary hubs', () => {
    for (const path of ['/', '/articles', '/category', '/notes', '/projects']) {
      expect(getPagePolicy({}, { route: path, asPath: path }).index).toBe(true)
    }
  })

  it('noindexes thin tag pages until their post count reaches the threshold', () => {
    expect(DEFAULT_TAG_INDEX_THRESHOLD).toBe(2)
    expect(
      getPagePolicy(
        { postCount: 1 },
        { route: '/tag/[tag]', asPath: '/tag/seo' }
      ).index
    ).toBe(false)
    expect(
      getPagePolicy(
        { postCount: 2 },
        { route: '/tag/[tag]', asPath: '/tag/seo' }
      ).index
    ).toBe(true)
    expect(
      getPagePolicy(
        { postCount: 2, tagIndexThreshold: 3 },
        { route: '/tag/[tag]', asPath: '/tag/seo' }
      ).index
    ).toBe(false)
  })

  it('selects structured data types for home, posts, hubs, and about', () => {
    expect(getStructuredDataType({}, { asPath: '/' })).toBe('WebSite')
    expect(
      getStructuredDataType(
        { post: { type: 'Post', slug: 'articles/hello' } },
        { asPath: '/articles/hello' }
      )
    ).toBe('BlogPosting')
    expect(getStructuredDataType({}, { asPath: '/notes' })).toBe(
      'CollectionPage'
    )
    expect(
      getStructuredDataType(
        { post: { type: 'Page', slug: 'about' } },
        { asPath: '/about' }
      )
    ).toBe('ProfilePage')
  })
})
