import {
  getFeaturedPosts,
  getIndexablePages,
  getLatestArticles,
  getLatestNotes,
  getPostsByContentType,
  getProjects,
  getPublishedPosts,
  getTopicHub,
  getTopicSummaries,
  isPublishedPost
} from '@/lib/content/selectors'

const post = (id, overrides = {}) => ({
  id,
  type: 'Post',
  status: 'Published',
  publishDate: Date.parse('2026-01-01T00:00:00Z'),
  tags: [],
  ...overrides
})

describe('content selectors', () => {
  test('recognizes published posts while preserving configured source order', () => {
    const tieA = post('tie-a', { publishDate: 20 })
    const tieB = post('tie-b', { publishDate: 20 })
    const pages = [
      post('old', { publishDate: 10 }),
      tieA,
      tieB,
      post('draft', { status: 'Draft', publishDate: 30 }),
      { id: 'page', type: 'Page', status: 'Published', publishDate: 40 }
    ]

    expect(isPublishedPost(tieA)).toBe(true)
    expect(isPublishedPost()).toBe(false)
    expect(getPublishedPosts(pages).map(page => page.id)).toEqual([
      'old',
      'tie-a',
      'tie-b'
    ])
    expect(pages.map(page => page.id)).toEqual([
      'old',
      'tie-a',
      'tie-b',
      'draft',
      'page'
    ])
  })

  test('supports featured fallback, type aliases, limits, and omitted filters', () => {
    const pages = [
      post('article', { publishDate: 50 }),
      post('note', { contentType: 'TIL', publishDate: 40 }),
      post('guide', { contentType: 'Guide', publishDate: 30 }),
      post('project', { contentType: 'Project', publishDate: 20 }),
      post('featured-tag', { tags: ['Recommend'], publishDate: 10 }),
      post('featured-checkbox', { featured: true, publishDate: 5 })
    ]

    expect(getPostsByContentType(pages).map(page => page.id)).toEqual([
      'article',
      'note',
      'guide',
      'project',
      'featured-tag',
      'featured-checkbox'
    ])
    expect(
      getPostsByContentType(pages, ['Note', 'guide']).map(page => page.id)
    ).toEqual(['note', 'guide'])
    expect(getLatestArticles(pages, 2).map(page => page.id)).toEqual([
      'article',
      'featured-tag'
    ])
    expect(getLatestNotes(pages).map(page => page.id)).toEqual(['note'])
    expect(getProjects(pages).map(page => page.id)).toEqual(['project'])
    expect(getFeaturedPosts(pages, 1).map(page => page.id)).toEqual([
      'featured-tag'
    ])
    expect(getFeaturedPosts()).toEqual([])
  })

  test('builds route-ready topic hubs with stable groups and tags', () => {
    const pages = [
      post('note', {
        category: 'Engineering',
        contentType: 'Note',
        publishDate: 30,
        lastEditedDate: '2026-07-20T00:00:00Z',
        lastEditedDay: 'Jul 20, 2026',
        tags: ['Linux', 'Systems']
      }),
      post('guide', {
        category: 'Engineering',
        contentType: 'Guide',
        featured: true,
        publishDate: 20,
        lastEditedDate: '2026-07-21T00:00:00Z',
        lastEditedDay: 'Jul 21, 2026',
        tags: ['Systems', 'How-to']
      }),
      post('project', {
        category: 'Engineering',
        contentType: 'Project',
        publishDate: 10,
        tags: ['Portfolio']
      }),
      post('other', { category: 'Research', publishDate: 40 })
    ]

    const hub = getTopicHub(pages, 'Engineering')

    expect(Object.keys(hub)).toEqual([
      'category',
      'posts',
      'startHere',
      'guides',
      'articles',
      'notes',
      'projects',
      'tags',
      'lastUpdated'
    ])
    expect(hub.category).toBe('Engineering')
    expect(hub.posts.map(page => page.id)).toEqual(['note', 'guide', 'project'])
    expect(hub.startHere.map(page => page.id)).toEqual(['guide'])
    expect(hub.guides.map(page => page.id)).toEqual(['guide'])
    expect(hub.articles).toEqual([])
    expect(hub.notes.map(page => page.id)).toEqual(['note'])
    expect(hub.projects.map(page => page.id)).toEqual(['project'])
    expect(hub.tags).toEqual(['Linux', 'Systems', 'How-to', 'Portfolio'])
    expect(hub.lastUpdated).toBe('Jul 21, 2026')
  })

  test('summarizes categories in configured source order and honors the limit', () => {
    const pages = Array.from({ length: 6 }, (_, index) =>
      post(`post-${5 - index}`, {
        category: `Topic ${5 - index}`,
        publishDate: 5 - index
      })
    )

    const summaries = getTopicSummaries(pages)

    expect(summaries).toHaveLength(5)
    expect(summaries.map(summary => summary.category)).toEqual([
      'Topic 5',
      'Topic 4',
      'Topic 3',
      'Topic 2',
      'Topic 1'
    ])
    expect(summaries[0]).toEqual({ category: 'Topic 5', count: 1 })
  })

  test('returns only published route pages that allow indexing', () => {
    const pages = [
      post('post', { publishDate: 10 }),
      post('hidden-post', { noIndex: true, publishDate: 30 }),
      { id: 'page', type: 'Page', status: 'Published', publishDate: 20 },
      { id: 'menu', type: 'Menu', status: 'Published', publishDate: 40 },
      post('draft', { status: 'Draft', publishDate: 50 })
    ]

    expect(getIndexablePages(pages).map(page => page.id)).toEqual([
      'post',
      'page'
    ])
    expect(getIndexablePages()).toEqual([])
  })

  test('returns an empty all-topic hub when arguments are omitted', () => {
    expect(getTopicHub()).toEqual({
      category: '',
      posts: [],
      startHere: [],
      guides: [],
      articles: [],
      notes: [],
      projects: [],
      tags: [],
      lastUpdated: null
    })
  })
})
