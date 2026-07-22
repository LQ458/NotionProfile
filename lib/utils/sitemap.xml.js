import BLOG from '@/blog.config'
import { siteConfig } from '@/lib/config'
import {
  DEFAULT_TAG_INDEX_THRESHOLD,
  hasNoIndexFlag,
  shouldIndexPage
} from '@/lib/seo/page-policy'
import { toSitemapDateString } from '@/lib/sitemap-utils'
import {
  buildCanonicalUrl,
  isAbsoluteHttpUrl,
  isSameSiteUrl,
  normalizeSiteUrl
} from '@/lib/utils/seo-url'
import fs from 'fs'

const DEFAULT_HUBS = [
  { path: '', priority: '1.0' },
  { path: 'category', priority: '0.8' },
  { path: 'notes', priority: '0.8' },
  { path: 'projects', priority: '0.8' },
  { path: 'archive', priority: '0.7' }
]

const getPagePath = page => page?.href || page?.slug || ''

const normalizeComparablePath = path =>
  String(path || '')
    .split(/[?#]/)[0]
    .replace(/^\/+|\/+$/g, '')
    .replace(/\.html$/i, '')
    .toLowerCase()

const isPublishedPage = page =>
  !page?.status ||
  page.status === 'Published' ||
  page.status === BLOG.NOTION_PROPERTY_NAME.status_publish

const getCategories = page => {
  const categories = Array.isArray(page?.category)
    ? page.category
    : [page?.category]
  return categories
    .map(category => String(category || '').trim())
    .filter(Boolean)
}

const getTags = page => {
  const tags = Array.isArray(page?.tags)
    ? page.tags
    : page?.tagItems?.map(tag => tag?.name)
  return (tags || []).map(tag => String(tag || '').trim()).filter(Boolean)
}

export const isSitemapPage = (page, baseUrl) => {
  const path = getPagePath(page)
  if (
    !path ||
    path.startsWith('#') ||
    (/^[a-z][a-z\d+.-]*:/i.test(path) && !isAbsoluteHttpUrl(path)) ||
    !isPublishedPage(page) ||
    hasNoIndexFlag(page)
  ) {
    return false
  }
  if (isAbsoluteHttpUrl(path) && !isSameSiteUrl(path, baseUrl)) return false

  return shouldIndexPage({ post: page, path })
}

export const getUniqueSitemapFields = fields => {
  const uniqueFields = new Map()

  fields.filter(Boolean).forEach(field => {
    if (!field?.loc) return
    const existingField = uniqueFields.get(field.loc)
    if (
      !existingField ||
      new Date(field.lastmod).getTime() >
        new Date(existingField.lastmod).getTime()
    ) {
      uniqueFields.set(field.loc, field)
    }
  })

  return Array.from(uniqueFields.values())
}

export const buildSitemapFields = ({
  baseUrl,
  subPath = '',
  allPages = [],
  locale = '',
  tagIndexThreshold = DEFAULT_TAG_INDEX_THRESHOLD
} = {}) => {
  const normalizedBaseUrl = normalizeSiteUrl(baseUrl)
  if (!normalizedBaseUrl) return []

  const dateNow = toSitemapDateString(new Date())
  const pages = Array.isArray(allPages) ? allPages : []
  const explicitlyHiddenPaths = new Set(
    pages
      .filter(hasNoIndexFlag)
      .flatMap(page => [page?.href, page?.slug])
      .map(normalizeComparablePath)
      .filter(Boolean)
  )

  const hubFields = DEFAULT_HUBS.filter(
    hub => !explicitlyHiddenPaths.has(hub.path)
  ).map(hub => ({
    loc: buildCanonicalUrl({
      baseUrl: normalizedBaseUrl,
      subPath,
      locale,
      path: hub.path
    }),
    lastmod: dateNow,
    changefreq: 'daily',
    priority: hub.priority
  }))

  const eligiblePages = pages.filter(page =>
    isSitemapPage(page, normalizedBaseUrl)
  )
  const pageFields = eligiblePages.map(page => ({
    loc: buildCanonicalUrl({
      baseUrl: normalizedBaseUrl,
      subPath,
      locale,
      path: getPagePath(page)
    }),
    lastmod: toSitemapDateString(
      page?.lastEditedDay || page?.publishDay,
      dateNow
    ),
    changefreq: 'daily',
    priority: '0.7'
  }))

  const categoryFields = Array.from(
    new Set(eligiblePages.flatMap(getCategories))
  ).map(category => ({
    loc: buildCanonicalUrl({
      baseUrl: normalizedBaseUrl,
      subPath,
      locale,
      path: 'category/' + encodeURIComponent(category)
    }),
    lastmod: dateNow,
    changefreq: 'daily',
    priority: '0.7'
  }))

  const tagCounts = new Map()
  eligiblePages.forEach(page => {
    getTags(page).forEach(tag => {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)
    })
  })
  const tagFields = Array.from(tagCounts.entries())
    .filter(([tag, postCount]) =>
      shouldIndexPage({
        path: 'tag/' + tag,
        postCount,
        tagIndexThreshold
      })
    )
    .map(([tag]) => ({
      loc: buildCanonicalUrl({
        baseUrl: normalizedBaseUrl,
        subPath,
        locale,
        path: 'tag/' + encodeURIComponent(tag)
      }),
      lastmod: dateNow,
      changefreq: 'daily',
      priority: '0.6'
    }))

  return getUniqueSitemapFields(
    hubFields.concat(categoryFields, tagFields, pageFields)
  )
}

/**
 * Generate the static sitemap used by export deployments.
 */
export function generateSitemapXml({ allPages, NOTION_CONFIG }) {
  const link = siteConfig('LINK', BLOG.LINK, NOTION_CONFIG)
  const subPath = siteConfig('SUB_PATH', BLOG.SUB_PATH, NOTION_CONFIG)
  const urls = buildSitemapFields({ baseUrl: link, subPath, allPages })
  const xml = createSitemapXml(urls)

  try {
    fs.writeFileSync('sitemap.xml', xml)
    fs.writeFileSync('./public/sitemap.xml', xml)
  } catch (error) {
    console.warn('无法写入文件', error)
  }
}

const escapeXml = value =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

export function createSitemapXml(urls) {
  const urlsXml = urls
    .map(item => {
      const priority = item.priority
        ? '\n    <priority>' + escapeXml(item.priority) + '</priority>'
        : ''
      return (
        '<url>\n' +
        '    <loc>' +
        escapeXml(item.loc) +
        '</loc>\n' +
        '    <lastmod>' +
        escapeXml(item.lastmod) +
        '</lastmod>\n' +
        '    <changefreq>' +
        escapeXml(item.changefreq) +
        '</changefreq>' +
        priority +
        '\n    </url>'
      )
    })
    .join('\n    ')

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n' +
    '    xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"\n' +
    '    xmlns:xhtml="http://www.w3.org/1999/xhtml"\n' +
    '    xmlns:mobile="http://www.google.com/schemas/sitemap-mobile/1.0"\n' +
    '    xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    '    ' +
    urlsXml +
    '\n' +
    '    </urlset>'
  )
}
