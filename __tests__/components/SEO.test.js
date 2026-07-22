import { cleanup, render } from '@testing-library/react'
import SEO, { generateStructuredData, getSEOMeta } from '@/components/SEO'

const mockRouter = {
  route: '/search',
  asPath: '/search?q=seo',
  query: { s: 'seo' },
  locale: 'zh-CN',
  defaultLocale: 'zh-CN'
}

const mockConfigValues = {
  LINK: 'https://example.com',
  SUB_PATH: 'blog',
  TITLE: 'Example',
  DESCRIPTION: 'Example description',
  LANG: 'zh-CN',
  AUTHOR: 'Ada',
  BIO: 'Builder',
  KEYWORDS: 'notion,blog',
  BLOG_FAVICON: '/favicon.ico',
  FONT_URL: [],
  CONTACT_GITHUB: 'https://github.com/ada'
}

jest.mock('next/router', () => ({
  useRouter: () => mockRouter
}))

jest.mock('@/lib/global', () => ({
  useGlobal: () => ({
    locale: {
      NAV: {
        SEARCH: 'Search',
        ARCHIVE: 'Archive',
        PAGE_NOT_FOUND: 'Not found'
      },
      COMMON: {
        CATEGORY: 'Category',
        TAGS: 'Tags'
      }
    }
  })
}))

jest.mock('@/lib/config', () => ({
  siteConfig: jest.fn((key, defaultValue, extendConfig = {}) => {
    if (
      extendConfig &&
      Object.prototype.hasOwnProperty.call(extendConfig, key)
    ) {
      return extendConfig[key]
    }
    return Object.prototype.hasOwnProperty.call(mockConfigValues, key)
      ? mockConfigValues[key]
      : defaultValue
  })
}))

jest.mock('@/lib/utils', () => ({
  loadExternalResource: jest.fn(() => Promise.resolve())
}))

const siteInfo = {
  title: 'Example',
  description: 'Example description',
  link: 'https://example.com',
  pageCover: '/cover.jpg',
  icon: '/avatar.png'
}

describe('SEO', () => {
  afterEach(() => {
    cleanup()
    document.head.innerHTML = ''
    Object.assign(mockRouter, {
      route: '/search',
      asPath: '/search?q=seo',
      query: { s: 'seo' },
      locale: 'zh-CN',
      defaultLocale: 'zh-CN'
    })
  })

  it('emits one canonical, absolute images, noindex, and feed discovery', () => {
    const { container } = render(
      <SEO siteInfo={siteInfo} NOTION_CONFIG={{ SUB_PATH: 'blog' }} />
    )

    const canonicals = container.querySelectorAll('link[rel="canonical"]')
    expect(canonicals).toHaveLength(1)
    expect(canonicals[0]).toHaveAttribute(
      'href',
      'https://example.com/blog/search'
    )
    expect(container.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, follow'
    )
    expect(
      container.querySelector('meta[property="og:image"]')
    ).toHaveAttribute('content', 'https://example.com/blog/cover.jpg')
    expect(
      container.querySelector('meta[name="twitter:image"]')
    ).toHaveAttribute('content', 'https://example.com/blog/cover.jpg')

    const alternates = Array.from(
      container.querySelectorAll('link[rel="alternate"]')
    ).map(link => [link.type, link.href])
    expect(alternates).toEqual(
      expect.arrayContaining([
        ['application/rss+xml', 'https://example.com/blog/rss/feed.xml'],
        ['application/atom+xml', 'https://example.com/blog/rss/atom.xml'],
        ['application/feed+json', 'https://example.com/blog/rss/feed.json']
      ])
    )
  })

  it('keeps locale-aware article URLs and emits absolute BlogPosting data', () => {
    Object.assign(mockRouter, {
      route: '/[prefix]/[slug]',
      asPath: '/articles/hello?utm_source=test',
      query: {},
      locale: 'en',
      defaultLocale: 'zh-CN'
    })
    const post = {
      type: 'Post',
      slug: 'articles/hello',
      title: 'Hello',
      summary: 'A post',
      publishDay: '2026-07-01',
      pageCoverThumbnail: '/hello.jpg',
      tags: ['SEO']
    }

    const { container } = render(
      <SEO
        siteInfo={siteInfo}
        post={post}
        NOTION_CONFIG={{ SUB_PATH: 'blog' }}
      />
    )

    expect(container.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://example.com/blog/en/articles/hello'
    )
    const structuredData = JSON.parse(
      container.querySelector('script[type="application/ld+json"]').textContent
    )
    expect(structuredData).toMatchObject({
      '@type': 'BlogPosting',
      url: 'https://example.com/blog/en/articles/hello',
      image: 'https://example.com/blog/hello.jpg',
      author: {
        '@type': 'Person',
        sameAs: ['https://github.com/ada']
      },
      publisher: {
        logo: {
          url: 'https://example.com/blog/avatar.png'
        }
      }
    })
  })

  it('models about as a ProfilePage with a Person entity', () => {
    const data = generateStructuredData({
      type: 'ProfilePage',
      meta: { title: 'About Ada', description: 'Builder' },
      siteInfo,
      url: 'https://example.com/about',
      siteUrl: 'https://example.com',
      image: 'https://example.com/cover.jpg',
      logoUrl: 'https://example.com/avatar.png',
      author: 'Ada',
      bio: 'Builder',
      sameAs: ['https://github.com/ada']
    })

    expect(data).toMatchObject({
      '@type': 'ProfilePage',
      mainEntity: {
        '@type': 'Person',
        name: 'Ada',
        sameAs: ['https://github.com/ada']
      }
    })
  })

  it.each([
    ['notes', 'Notes'],
    ['projects', 'Projects']
  ])('provides collection metadata for /%s', (slug, title) => {
    expect(
      getSEOMeta(
        { siteInfo },
        {
          route: '/[prefix]',
          asPath: '/' + slug,
          query: {},
          locale: 'zh-CN'
        }
      )
    ).toMatchObject({
      title: title + ' | Example',
      description: 'Example description',
      slug
    })
  })
})
