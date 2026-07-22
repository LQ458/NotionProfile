import {
  buildAbsoluteUrl,
  buildCanonicalUrl,
  buildFeedUrls,
  isSameSiteUrl,
  normalizeSiteUrl,
  toAbsoluteImageUrl
} from '@/lib/utils/seo-url'

describe('SEO URL helpers', () => {
  it('builds a locale-aware canonical URL without duplicating known prefixes', () => {
    expect(
      buildCanonicalUrl({
        baseUrl: 'https://example.com/',
        subPath: '/blog/',
        locale: 'en',
        path: '/en/articles/hello?preview=1#intro'
      })
    ).toBe('https://example.com/blog/en/articles/hello')

    expect(
      buildCanonicalUrl({
        baseUrl: 'https://example.com/blog',
        subPath: 'blog',
        locale: 'en',
        path: '/blog/en/articles/hello'
      })
    ).toBe('https://example.com/blog/en/articles/hello')
  })

  it('makes relative media absolute while preserving external CDN URLs', () => {
    expect(
      toAbsoluteImageUrl('/images/card.jpg', {
        baseUrl: 'https://example.com',
        subPath: 'blog'
      })
    ).toBe('https://example.com/blog/images/card.jpg')

    expect(
      toAbsoluteImageUrl('https://cdn.example.net/card.jpg?width=1200', {
        baseUrl: 'https://example.com'
      })
    ).toBe('https://cdn.example.net/card.jpg?width=1200')
  })

  it('builds absolute RSS, Atom, and JSON feed URLs for a scope', () => {
    expect(
      buildFeedUrls({
        baseUrl: 'https://example.com',
        subPath: 'blog',
        scope: 'category/Engineering'
      })
    ).toEqual({
      rss: 'https://example.com/blog/rss/category/Engineering/feed.xml',
      atom: 'https://example.com/blog/rss/category/Engineering/atom.xml',
      json: 'https://example.com/blog/rss/category/Engineering/feed.json'
    })
  })

  it('normalizes site roots and identifies external hosts', () => {
    expect(normalizeSiteUrl('https://example.com/', '/blog/')).toBe(
      'https://example.com/blog'
    )
    expect(
      buildAbsoluteUrl({
        baseUrl: 'https://example.com',
        path: 'notes/today'
      })
    ).toBe('https://example.com/notes/today')
    expect(
      isSameSiteUrl('https://example.com/about', 'https://example.com')
    ).toBe(true)
    expect(
      isSameSiteUrl('https://external.test/about', 'https://example.com')
    ).toBe(false)
  })
})
