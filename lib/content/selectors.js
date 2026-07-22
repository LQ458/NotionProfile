import { normalizeContentMetadata } from './normalize'

export function isPublishedPost(page) {
  return page?.type === 'Post' && page?.status === 'Published'
}

export function getPublishedPosts(pages = []) {
  // SiteDataApi already applies the configured Notion/date order and pinned
  // ordering. Preserve that source order when deriving editorial sections.
  return asPages(pages).filter(isPublishedPost)
}

export function getFeaturedPosts(pages = [], limit = 4) {
  const posts = getPublishedPosts(pages).filter(
    page => normalizeContentMetadata(page).featured
  )
  return applyLimit(posts, limit)
}

export function getPostsByContentType(pages = [], types, limit) {
  if (typeof types === 'number' && limit === undefined) {
    limit = types
    types = undefined
  }

  const requestedTypes = normalizeRequestedTypes(types)
  const posts = getPublishedPosts(pages).filter(page => {
    if (requestedTypes.size === 0) return true
    const contentType = normalizeContentMetadata(page).contentType.toLowerCase()
    return requestedTypes.has(contentType)
  })

  return applyLimit(posts, limit)
}

export function getLatestArticles(pages = [], limit = 6) {
  return getPostsByContentType(pages, 'Article', limit)
}

export function getLatestNotes(pages = [], limit = 6) {
  return getPostsByContentType(pages, 'Note', limit)
}

export function getProjects(pages = [], limit = 4) {
  return getPostsByContentType(pages, 'Project', limit)
}

export function getTopicSummaries(pages = [], limit = 5) {
  const summaries = []
  const byCategory = new Map()

  for (const post of getPublishedPosts(pages)) {
    const category = normalizeScalar(post.category)
    if (!category) continue
    const existing = byCategory.get(category)
    if (existing) {
      existing.count += 1
      continue
    }
    const summary = { category, count: 1 }
    byCategory.set(category, summary)
    summaries.push(summary)
  }

  return applyLimit(summaries, limit)
}

export function getTopicHub(pages = [], category) {
  const normalizedCategory = normalizeScalar(category)
  const posts = getPublishedPosts(pages).filter(
    page =>
      !normalizedCategory ||
      normalizeScalar(page.category) === normalizedCategory
  )

  return {
    category: normalizedCategory,
    posts,
    startHere: getFeaturedPosts(posts),
    guides: getPostsByContentType(posts, 'Guide'),
    articles: getPostsByContentType(posts, 'Article'),
    notes: getPostsByContentType(posts, 'Note'),
    projects: getPostsByContentType(posts, 'Project'),
    tags: collectTags(posts),
    lastUpdated: getLastUpdated(posts)
  }
}

export function getIndexablePages(pages = []) {
  const indexableTypes = new Set(['Post', 'Page'])
  return asPages(pages).filter(
    page =>
      page?.status === 'Published' &&
      indexableTypes.has(page?.type) &&
      !normalizeContentMetadata(page).noIndex
  )
}

function normalizeRequestedTypes(types) {
  const values = Array.isArray(types) ? types : types == null ? [] : [types]
  const normalized = values
    .map(type =>
      normalizeContentMetadata({
        type: 'Post',
        contentType: type
      }).contentType.toLowerCase()
    )
    .filter(Boolean)
  return new Set(normalized)
}

function getLastUpdated(posts) {
  let latest = null
  let label = null
  for (const post of posts) {
    const candidates = [
      { label: post?.lastEditedDay, value: post?.lastEditedDate },
      { label: post?.lastEditedDay, value: post?.last_edited_time },
      { label: post?.publishDay, value: post?.publishDate },
      { label: post?.publishDay, value: post?.date }
    ]
    for (const candidate of candidates) {
      const timestamp = toTimestamp(candidate.value)
      if (timestamp === null) continue
      if (latest === null || timestamp > latest) {
        latest = timestamp
        label =
          normalizeScalar(candidate.label) ||
          new Date(timestamp).toISOString().slice(0, 10)
      }
      break
    }
  }
  return label
}

function toTimestamp(value) {
  if (value === null || value === undefined || value === '') return null
  if (value instanceof Date) {
    const timestamp = value.getTime()
    return Number.isNaN(timestamp) ? null : timestamp
  }
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (Array.isArray(value)) {
    for (const item of value) {
      const timestamp = toTimestamp(item)
      if (timestamp !== null) return timestamp
    }
    return null
  }
  if (typeof value === 'object') {
    return toTimestamp(
      value.start ?? value.start_date ?? value.date ?? value.value
    )
  }

  const timestamp = Date.parse(String(value))
  return Number.isNaN(timestamp) ? null : timestamp
}

function collectTags(posts) {
  const tags = []
  const seen = new Set()
  for (const post of posts) {
    for (const tag of normalizeList(post.tags)) {
      if (seen.has(tag)) continue
      seen.add(tag)
      tags.push(tag)
    }
  }
  return tags
}

function normalizeList(value) {
  const values = Array.isArray(value) ? value.flat(Infinity) : [value]
  const items = []
  for (const item of values) {
    if (item && typeof item === 'object') {
      const text = normalizeScalar(item.name ?? item.value ?? item.plain_text)
      if (text) items.push(text)
      continue
    }
    String(item ?? '')
      .split(/[\n,;]+/)
      .map(text => text.trim())
      .filter(Boolean)
      .forEach(text => items.push(text))
  }
  return items
}

function normalizeScalar(value) {
  if (Array.isArray(value)) return normalizeScalar(value[0])
  if (value && typeof value === 'object') {
    return normalizeScalar(
      value.name ?? value.value ?? value.plain_text ?? value.select
    )
  }
  return String(value ?? '').trim()
}

function applyLimit(items, limit) {
  if (limit === undefined || limit === null || limit === '') return [...items]
  const numericLimit = Number(limit)
  if (!Number.isFinite(numericLimit)) return [...items]
  return items.slice(0, Math.max(0, Math.floor(numericLimit)))
}

function asPages(pages) {
  return Array.isArray(pages) ? pages : []
}
