import fs from 'fs'
import BLOG from '@/blog.config'
import { buildSitemapFields, generateSitemapXml } from '@/lib/utils/sitemap.xml'
import { siteConfig } from '@/lib/config'

jest.mock('@/lib/config', () => ({
  siteConfig: jest.fn((key, defaultVal, extendConfig = {}) => {
    if (key === 'LINK' && extendConfig?.LINK) {
      return extendConfig.LINK
    }
    return defaultVal
  })
}))

describe('generateSitemapXml', () => {
  beforeEach(() => {
    siteConfig.mockClear()
  })

  it('does not generate invalid duplicated-domain URLs for external links', () => {
    const writeSpy = jest
      .spyOn(fs, 'writeFileSync')
      .mockImplementation(() => {})

    generateSitemapXml({
      NOTION_CONFIG: {
        LINK: 'https://example.com/'
      },
      allPages: [
        {
          slug: '/hello-world',
          publishDay: '2026-02-20'
        },
        {
          slug: 'https://external.com/landing',
          publishDay: '2026-02-20'
        },
        {
          slug: 'https://example.com/internal/page',
          publishDay: 'invalid-date'
        },
        {
          slug: 'private',
          noIndex: true
        },
        {
          slug: 'search'
        },
        {
          slug: 'rss/feed.xml'
        },
        {
          slug: '#section'
        },
        {
          slug: 'mailto:test@example.com'
        }
      ]
    })

    expect(writeSpy).toHaveBeenCalledTimes(2)

    const xml = writeSpy.mock.calls[0][1]
    expect(xml).toContain('<loc>https://example.com/hello-world</loc>')
    expect(xml).toContain('<loc>https://example.com/internal/page</loc>')
    expect(xml).not.toContain('<loc>https://external.com/landing</loc>')
    expect(xml).not.toContain(
      'https://example.com/https://external.com/landing'
    )
    expect(xml).not.toContain('Invalid Date')
    expect(xml).not.toContain('<loc>https://example.com/private</loc>')
    expect(xml).not.toContain('<loc>https://example.com/search</loc>')
    expect(xml).not.toContain('<loc>https://example.com/rss/feed.xml</loc>')
    expect(xml).not.toContain('section')
    expect(xml).not.toContain('mailto')
    expect(xml).not.toContain('<loc>https://example.com/articles</loc>')
    expect(xml).toContain('<loc>https://example.com/notes</loc>')
    expect(xml).toContain('<loc>https://example.com/projects</loc>')

    writeSpy.mockRestore()
  })

  it('adds locale-aware category hubs and deduplicates content URLs', () => {
    const fields = buildSitemapFields({
      baseUrl: 'https://example.com/',
      subPath: 'blog',
      locale: 'en',
      allPages: [
        {
          slug: 'articles/one',
          status: 'Published',
          category: 'Product',
          tags: ['SEO', 'Thin'],
          publishDay: '2026-07-01'
        },
        {
          slug: 'articles/one',
          status: 'Published',
          category: ['Product', 'Engineering'],
          tags: ['SEO'],
          publishDay: '2026-07-02'
        },
        {
          slug: 'https://external.test/story',
          status: 'Published',
          category: 'External'
        }
      ]
    })
    const locations = fields.map(field => field.loc)

    expect(locations).toContain(
      'https://example.com/blog/en/category/Product'
    )
    expect(locations).toContain(
      'https://example.com/blog/en/category/Engineering'
    )
    expect(locations).toContain('https://example.com/blog/en/notes')
    expect(locations).toContain('https://example.com/blog/en/projects')
    expect(locations).not.toContain('https://example.com/blog/en/articles')
    expect(locations).toContain('https://example.com/blog/en/tag/SEO')
    expect(locations).not.toContain('https://example.com/blog/en/tag/Thin')
    expect(locations).not.toContain(
      'https://example.com/blog/en/category/External'
    )
    expect(
      locations.filter(
        location => location === 'https://example.com/blog/en/articles/one'
      )
    ).toHaveLength(1)
  })

  it('accepts normalized status after a custom publication label is mapped', () => {
    const previous = BLOG.NOTION_PROPERTY_NAME.status_publish
    BLOG.NOTION_PROPERTY_NAME.status_publish = '已发布'
    try {
      const fields = buildSitemapFields({
        baseUrl: 'https://example.com',
        allPages: [
          { slug: 'article/normalized', status: 'Published' },
          { slug: 'article/configured', status: '已发布' }
        ]
      })
      const locations = fields.map(field => field.loc)

      expect(locations).toContain('https://example.com/article/normalized')
      expect(locations).toContain('https://example.com/article/configured')
    } finally {
      BLOG.NOTION_PROPERTY_NAME.status_publish = previous
    }
  })
})
