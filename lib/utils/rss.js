import BLOG from '@/blog.config'
import NotionPage from '@/components/NotionPage'
import { getPostBlocks } from '@/lib/db/SiteDataApi'
import { formatNotionBlock } from '@/lib/db/notion/getPostBlocks'
import { decryptEmail } from '@/lib/plugins/mailEncrypt'
import {
  getContentType,
  hasNoIndexFlag,
  shouldIndexPage
} from '@/lib/seo/page-policy'
import { adapterNotionBlockMap } from '@/lib/utils/notion.util'
import {
  buildCanonicalUrl,
  buildFeedUrls,
  isAbsoluteHttpUrl,
  isSameSiteUrl,
  toAbsoluteImageUrl
} from '@/lib/utils/seo-url'
import { Feed } from 'feed'
import fs from 'fs'
import ReactDOMServer from 'react-dom/server'

const getPagePath = post => post?.href || post?.slug || ''

const getCategories = post => {
  const categories = Array.isArray(post?.category)
    ? post.category
    : [post?.category]
  return categories
    .map(category => String(category || '').trim())
    .filter(Boolean)
}

const isPublishedPost = post =>
  !post?.status ||
  post.status === 'Published' ||
  post.status === BLOG.NOTION_PROPERTY_NAME.status_publish

const isFeedPost = (post, baseUrl) => {
  const path = getPagePath(post)
  if (
    !path ||
    path.startsWith('#') ||
    (/^[a-z][a-z\d+.-]*:/i.test(path) && !isAbsoluteHttpUrl(path)) ||
    !isPublishedPost(post) ||
    hasNoIndexFlag(post) ||
    String(post?.type || 'Post').toLowerCase() !== 'post'
  ) {
    return false
  }
  if (isAbsoluteHttpUrl(path) && !isSameSiteUrl(path, baseUrl)) return false
  return shouldIndexPage({ post, path })
}

const isNotePost = post => {
  const contentType = String(getContentType(post)).trim().toLowerCase()
  const categories = getCategories(post).map(category => category.toLowerCase())
  const pathSegments = String(getPagePath(post))
    .split(/[?#]/)[0]
    .split('/')
    .filter(Boolean)

  return (
    contentType === 'note' ||
    contentType === 'notes' ||
    categories.includes('note') ||
    categories.includes('notes') ||
    (pathSegments[0]?.toLowerCase() === 'notes' && pathSegments.length > 1)
  )
}

const getPostDate = post => {
  const date = new Date(
    post?.publishDay || post?.publishDate || post?.lastEditedDay || Date.now()
  )
  return Number.isNaN(date.getTime()) ? new Date() : date
}

/**
 * Render a post body once for the primary feed. Scoped feeds intentionally use
 * summaries, so category membership never multiplies Notion block requests.
 */
export const createFeedContent = async post => {
  if (post?.password) return post.summary || ''

  const blockMap = await getPostBlocks(post.id, 'rss-content')
  if (!blockMap) return post?.summary || ''

  const normalizedBlockMap = adapterNotionBlockMap(blockMap)
  if (normalizedBlockMap?.block) {
    normalizedBlockMap.block = formatNotionBlock(normalizedBlockMap.block)
  }

  const content = ReactDOMServer.renderToString(
    <NotionPage post={{ ...post, blockMap: normalizedBlockMap }} />
  )
  const collectionRow =
    /<div class="notion-collection-row"><div class="notion-collection-row-body"><div class="notion-collection-row-property"><div class="notion-collection-column-title"><svg.*?class="notion-collection-column-title-icon">.*?<\/svg><div class="notion-collection-column-title-body">.*?<\/div><\/div><div class="notion-collection-row-value">.*?<\/div><\/div><\/div><\/div>/g
  return content.replace(collectionRow, '')
}

const getCachedFeedContent = (post, contentCache) => {
  const cacheKey = post?.id || getPagePath(post)
  if (!contentCache.has(cacheKey)) {
    contentCache.set(cacheKey, createFeedContent(post))
  }
  return contentCache.get(cacheKey)
}

const createFeed = async ({
  title,
  description,
  link,
  feedUrls,
  image,
  author,
  language,
  posts,
  baseUrl,
  subPath,
  includeFullContent,
  contentCache
}) => {
  const year = new Date().getFullYear()
  const feed = new Feed({
    title,
    description,
    id: link,
    link,
    language,
    favicon: image,
    copyright: 'All rights reserved ' + year + ', ' + author.name,
    author,
    feedLinks: {
      rss: feedUrls.rss,
      atom: feedUrls.atom,
      json: feedUrls.json
    }
  })

  for (const post of posts) {
    const content = includeFullContent
      ? await getCachedFeedContent(post, contentCache)
      : post?.summary || ''
    feed.addItem({
      title: post.title,
      id: buildCanonicalUrl({
        baseUrl,
        subPath,
        path: getPagePath(post)
      }),
      link: buildCanonicalUrl({
        baseUrl,
        subPath,
        path: getPagePath(post)
      }),
      description: post.summary,
      content,
      date: getPostDate(post)
    })
  }

  return feed
}

const writeFeedFiles = (feed, scope = '') => {
  const directory = ['./public/rss', scope].filter(Boolean).join('/')
  fs.mkdirSync(directory, { recursive: true })
  fs.writeFileSync(directory + '/feed.xml', feed.rss2())
  fs.writeFileSync(directory + '/atom.xml', feed.atom1())
  fs.writeFileSync(directory + '/feed.json', feed.json1())
}

const uniquePosts = posts => {
  const seen = new Set()
  return posts.filter(post => {
    const key = post?.id || getPagePath(post)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export const getScopedFeedPosts = ({ allPages, latestPosts, baseUrl }) => {
  const sourcePosts =
    Array.isArray(allPages) && allPages.length > 0
      ? allPages
      : latestPosts || []
  const posts = uniquePosts(
    sourcePosts.filter(post => isFeedPost(post, baseUrl))
  )
  const categories = new Map()

  posts.forEach(post => {
    getCategories(post).forEach(category => {
      const categoryPosts = categories.get(category) || []
      categoryPosts.push(post)
      categories.set(category, categoryPosts)
    })
  })

  return {
    categories,
    notes: posts.filter(isNotePost)
  }
}

/**
 * Generate the primary full-content feed plus summary-only category and notes
 * feeds. The latter never refetch Notion bodies.
 */
export async function generateRss(props) {
  const {
    NOTION_CONFIG = {},
    siteInfo = {},
    latestPosts = [],
    allPages = []
  } = props
  const title = siteInfo.title
  const description = siteInfo.description
  const baseUrl = NOTION_CONFIG.LINK || siteInfo.link || BLOG.LINK
  const subPath = NOTION_CONFIG.SUB_PATH || BLOG.SUB_PATH || ''
  const authorName = NOTION_CONFIG.AUTHOR || BLOG.AUTHOR
  const language = NOTION_CONFIG.LANG || BLOG.LANG
  const scopedPosts = getScopedFeedPosts({
    allPages,
    latestPosts,
    baseUrl
  })
  const expectedFeedPaths = [
    './public/rss/feed.xml',
    ...Array.from(scopedPosts.categories.keys()).map(
      category =>
        './public/rss/category/' + encodeURIComponent(category) + '/feed.xml'
    ),
    ...(scopedPosts.notes.length > 0 ? ['./public/rss/notes/feed.xml'] : [])
  ]
  const author = {
    name: authorName,
    email: decryptEmail(NOTION_CONFIG.CONTACT_EMAIL || BLOG.CONTACT_EMAIL),
    link: buildCanonicalUrl({ baseUrl, subPath })
  }

  if (expectedFeedPaths.every(path => isFeedRecentlyUpdated(path, 10))) return

  console.log('[RSS订阅] 生成/rss/feed.xml')
  const contentCache = new Map()
  const mainPosts = uniquePosts(
    latestPosts.filter(post => isFeedPost(post, baseUrl))
  )
  const mainFeedUrls = buildFeedUrls({ baseUrl, subPath })
  const mainFeed = await createFeed({
    title,
    description,
    link: buildCanonicalUrl({ baseUrl, subPath }),
    feedUrls: mainFeedUrls,
    image: toAbsoluteImageUrl('/favicon.png', { baseUrl, subPath }),
    author,
    language,
    posts: mainPosts,
    baseUrl,
    subPath,
    includeFullContent: true,
    contentCache
  })
  try {
    writeFeedFiles(mainFeed)

    for (const [category, posts] of scopedPosts.categories.entries()) {
      const scope = 'category/' + encodeURIComponent(category)
      const categoryFeed = await createFeed({
        title: title + ' - ' + category,
        description,
        link: buildCanonicalUrl({
          baseUrl,
          subPath,
          path: 'category/' + encodeURIComponent(category)
        }),
        feedUrls: buildFeedUrls({ baseUrl, subPath, scope }),
        image: toAbsoluteImageUrl('/favicon.png', { baseUrl, subPath }),
        author,
        language,
        posts,
        baseUrl,
        subPath,
        includeFullContent: false,
        contentCache
      })
      writeFeedFiles(categoryFeed, scope)
    }

    if (scopedPosts.notes.length > 0) {
      const scope = 'notes'
      const notesFeed = await createFeed({
        title: title + ' - Notes',
        description,
        link: buildCanonicalUrl({ baseUrl, subPath, path: 'notes' }),
        feedUrls: buildFeedUrls({ baseUrl, subPath, scope }),
        image: toAbsoluteImageUrl('/favicon.png', { baseUrl, subPath }),
        author,
        language,
        posts: scopedPosts.notes,
        baseUrl,
        subPath,
        includeFullContent: false,
        contentCache
      })
      writeFeedFiles(notesFeed, scope)
    }
  } catch (error) {
    // Vercel's runtime filesystem is read-only. Builds and VPS deployments can
    // persist these files; runtime requests simply keep serving the last build.
  }
}

export function isFeedRecentlyUpdated(filePath, intervalMinutes = 60) {
  try {
    const stats = fs.statSync(filePath)
    const timeDifference = (Date.now() - stats.mtime.getTime()) / (1000 * 60)
    return timeDifference < intervalMinutes
  } catch (error) {
    return false
  }
}
