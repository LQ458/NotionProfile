import fs from 'fs'
import BLOG from '@/blog.config'
import { generateRss, getScopedFeedPosts } from '@/lib/utils/rss'
import { getPostBlocks } from '@/lib/db/SiteDataApi'
import { formatNotionBlock } from '@/lib/db/notion/getPostBlocks'
import { adapterNotionBlockMap } from '@/lib/utils/notion.util'

const addItemMock = jest.fn()
const rss2Mock = jest.fn(() => '<rss>ok</rss>')
const atom1Mock = jest.fn(() => '<atom>ok</atom>')
const json1Mock = jest.fn(() => '{"ok":true}')

jest.mock('feed', () => ({
  Feed: jest.fn().mockImplementation(() => ({
    addItem: addItemMock,
    rss2: rss2Mock,
    atom1: atom1Mock,
    json1: json1Mock
  }))
}))

jest.mock('react-dom/server', () => ({
  __esModule: true,
  default: {
    renderToString: jest.fn(() => '<div>rss-content</div>')
  }
}))

jest.mock('@/components/NotionPage', () => ({
  __esModule: true,
  default: () => null
}))

jest.mock('@/lib/db/SiteDataApi', () => ({
  getPostBlocks: jest.fn()
}))

jest.mock('@/lib/db/notion/getPostBlocks', () => ({
  formatNotionBlock: jest.fn(block => block)
}))

jest.mock('@/lib/utils/notion.util', () => ({
  adapterNotionBlockMap: jest.fn(blockMap => blockMap)
}))

describe('generateRss', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(fs, 'statSync').mockImplementation(() => {
      throw new Error('ENOENT')
    })
    jest.spyOn(fs, 'mkdirSync').mockImplementation(() => {})
    jest.spyOn(fs, 'writeFileSync').mockImplementation(() => {})
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('adapts and formats blockMap before rendering RSS content', async () => {
    const rawBlockMap = {
      block: {
        x1: { id: 'x1', type: 'text' }
      }
    }
    const adaptedBlockMap = {
      block: {
        y1: { id: 'y1', type: 'text' }
      }
    }
    const formattedBlock = {
      y1: { id: 'y1', type: 'text', properties: {} }
    }

    getPostBlocks.mockResolvedValue(rawBlockMap)
    adapterNotionBlockMap.mockReturnValue(adaptedBlockMap)
    formatNotionBlock.mockReturnValue(formattedBlock)

    await generateRss({
      NOTION_CONFIG: {
        AUTHOR: 'author',
        LANG: 'zh-CN',
        SUB_PATH: '',
        CONTACT_EMAIL: ''
      },
      siteInfo: {
        title: 'site',
        description: 'desc',
        link: 'https://example.com'
      },
      latestPosts: [
        {
          id: 'post-1',
          slug: 'hello',
          title: 'Hello',
          summary: 'Summary',
          publishDay: '2026-02-18'
        }
      ]
    })

    expect(getPostBlocks).toHaveBeenCalledWith('post-1', 'rss-content')
    expect(adapterNotionBlockMap).toHaveBeenCalledWith(rawBlockMap)
    expect(formatNotionBlock).toHaveBeenCalledWith(
      expect.objectContaining({
        y1: expect.objectContaining({ id: 'y1', type: 'text' })
      })
    )
    expect(addItemMock).toHaveBeenCalledWith(
      expect.objectContaining({
        content: '<div>rss-content</div>'
      })
    )
    expect(fs.writeFileSync).toHaveBeenCalledTimes(3)
  })

  it('writes summary-only category and notes feeds without refetching bodies', async () => {
    const rawBlockMap = {
      block: {
        x1: { id: 'x1', type: 'text' }
      }
    }
    const note = {
      id: 'note-1',
      slug: 'notes/launch',
      type: 'Post',
      status: 'Published',
      contentType: 'Note',
      category: 'Product Strategy',
      title: 'Launch note',
      summary: 'Short update',
      publishDay: '2026-07-20'
    }
    getPostBlocks.mockResolvedValue(rawBlockMap)
    adapterNotionBlockMap.mockReturnValue(rawBlockMap)
    formatNotionBlock.mockReturnValue(rawBlockMap.block)

    await generateRss({
      NOTION_CONFIG: {
        AUTHOR: 'author',
        LANG: 'en',
        SUB_PATH: '',
        CONTACT_EMAIL: ''
      },
      siteInfo: {
        title: 'site',
        description: 'desc',
        link: 'https://example.com'
      },
      latestPosts: [note],
      allPages: [
        note,
        {
          ...note,
          id: 'hidden-note',
          slug: 'notes/hidden',
          category: 'Secret',
          noIndex: true
        }
      ]
    })

    expect(getPostBlocks).toHaveBeenCalledTimes(1)
    expect(getPostBlocks).toHaveBeenCalledWith('note-1', 'rss-content')
    expect(fs.writeFileSync).toHaveBeenCalledTimes(9)
    expect(fs.writeFileSync).toHaveBeenCalledWith(
      './public/rss/category/Product%20Strategy/feed.xml',
      '<rss>ok</rss>'
    )
    expect(fs.writeFileSync).toHaveBeenCalledWith(
      './public/rss/notes/feed.xml',
      '<rss>ok</rss>'
    )
    expect(
      fs.writeFileSync.mock.calls.some(([path]) => path.includes('Secret'))
    ).toBe(false)
    expect(addItemMock).toHaveBeenCalledTimes(3)
    expect(addItemMock.mock.calls.map(([item]) => item.content)).toEqual(
      expect.arrayContaining(['<div>rss-content</div>', 'Short update'])
    )
  })

  it('regenerates when an encoded scoped feed is missing and rejects invalid links', async () => {
    const categoryFeedPath = './public/rss/category/Product%20Strategy/feed.xml'
    fs.statSync.mockImplementation(path => {
      if (path === './public/rss/feed.xml') {
        return { mtime: new Date() }
      }
      throw new Error('ENOENT')
    })

    await generateRss({
      NOTION_CONFIG: {
        AUTHOR: 'author',
        LANG: 'en',
        SUB_PATH: '',
        CONTACT_EMAIL: ''
      },
      siteInfo: {
        title: 'site',
        description: 'desc',
        link: 'https://example.com'
      },
      latestPosts: [],
      allPages: [
        {
          id: 'post-1',
          slug: 'articles/one',
          type: 'Post',
          status: 'Published',
          category: 'Product Strategy',
          title: 'One',
          summary: 'Summary'
        },
        {
          id: 'hash',
          slug: '#section',
          type: 'Post',
          status: 'Published',
          category: 'Invalid'
        },
        {
          id: 'mail',
          slug: 'mailto:test@example.com',
          type: 'Post',
          status: 'Published',
          category: 'Invalid'
        }
      ]
    })

    expect(fs.statSync).toHaveBeenCalledWith(categoryFeedPath)
    expect(fs.writeFileSync).toHaveBeenCalledWith(
      categoryFeedPath,
      '<rss>ok</rss>'
    )
    expect(
      fs.writeFileSync.mock.calls.some(([path]) => path.includes('Invalid'))
    ).toBe(false)
    expect(getPostBlocks).not.toHaveBeenCalled()
  })

  it('accepts both normalized and custom configured published labels', () => {
    const previous = BLOG.NOTION_PROPERTY_NAME.status_publish
    BLOG.NOTION_PROPERTY_NAME.status_publish = '已发布'
    try {
      const result = getScopedFeedPosts({
        baseUrl: 'https://example.com',
        allPages: [
          {
            id: 'normalized',
            slug: 'article/normalized',
            type: 'Post',
            status: 'Published',
            category: 'Safety'
          },
          {
            id: 'configured',
            slug: 'article/configured',
            type: 'Post',
            status: '已发布',
            category: 'Safety'
          }
        ]
      })

      expect(result.categories.get('Safety').map(post => post.id)).toEqual([
        'normalized',
        'configured'
      ])
    } finally {
      BLOG.NOTION_PROPERTY_NAME.status_publish = previous
    }
  })
})
