export const DEFAULT_TAG_INDEX_THRESHOLD = 2

const TRUTHY_VALUES = new Set(['1', 'true', 'yes', 'on'])
const NOINDEX_SEGMENTS = new Set([
  '404',
  'subscribe-confirm',
  'preferences',
  'unsubscribe'
])
const asBoolean = value => {
  if (value === true) return true
  if (typeof value !== 'string') return false
  return TRUTHY_VALUES.has(value.trim().toLowerCase())
}

const normalizePath = value => {
  if (!value) return '/'

  try {
    const rawValue = String(value).trim()
    const pathname = /^(https?:)?\/\//i.test(rawValue)
      ? new URL(rawValue.startsWith('//') ? `https:${rawValue}` : rawValue)
          .pathname
      : rawValue.split(/[?#]/)[0]
    return `/${pathname.replace(/^\/+|\/+$/g, '')}`.toLowerCase()
  } catch (error) {
    return '/'
  }
}

const getSegments = value =>
  normalizePath(value)
    .split('/')
    .filter(Boolean)
    .map(segment => {
      try {
        return decodeURIComponent(segment)
      } catch (error) {
        return segment
      }
    })

const getPage = props => props?.post || props?.page || null

export const getContentType = page =>
  page?.contentType ||
  page?.content_type ||
  page?.ext?.contentType ||
  page?.ext?.content_type ||
  ''

export const hasNoIndexFlag = page =>
  [
    page?.noIndex,
    page?.noindex,
    page?.no_index,
    page?.ext?.noIndex,
    page?.ext?.noindex,
    page?.ext?.no_index
  ].some(asBoolean)

const getPolicyPaths = (props, router) => {
  const page = getPage(props)
  return [
    router?.route,
    router?.asPath,
    props?.path,
    props?.canonicalPath,
    page?.href,
    page?.slug
  ].filter(Boolean)
}

const isSearchPath = path => getSegments(path)[0] === 'search'

const isFeedPath = path => {
  const segments = getSegments(path)
  const lastSegment = segments[segments.length - 1] || ''
  return (
    segments[0] === 'rss' ||
    lastSegment === 'feed' ||
    lastSegment === 'feed.xml' ||
    lastSegment === 'feed.json' ||
    lastSegment === 'atom.xml' ||
    lastSegment === 'sitemap.xml'
  )
}

const isTagPath = path => getSegments(path)[0] === 'tag'

const getTagThreshold = props => {
  const configuredThreshold =
    props?.tagIndexThreshold ??
    props?.tagIndexMinPosts ??
    props?.NOTION_CONFIG?.TAG_INDEX_THRESHOLD ??
    props?.NOTION_CONFIG?.TAG_INDEX_MIN_POSTS
  const threshold = Number(configuredThreshold)

  return Number.isFinite(threshold) && threshold >= 1
    ? threshold
    : DEFAULT_TAG_INDEX_THRESHOLD
}

const getTagPostCount = props => {
  const count = Number(
    props?.postCount ??
      props?.tagPostCount ??
      props?.count ??
      props?.posts?.length
  )
  return Number.isFinite(count) ? count : 0
}

const getPrimarySegments = (props, router) => {
  const page = getPage(props)
  const path =
    props?.canonicalPath ||
    router?.asPath ||
    page?.href ||
    page?.slug ||
    router?.route ||
    '/'
  return getSegments(path)
}

export const getStructuredDataType = (props = {}, router = {}) => {
  const page = getPage(props)
  const segments = getPrimarySegments(props, router)
  const firstSegment = segments[0] || ''
  const lastSegment = segments[segments.length - 1] || ''
  const contentType = String(getContentType(page)).trim().toLowerCase()

  if (
    lastSegment === 'about' ||
    contentType === 'about' ||
    contentType === 'person' ||
    contentType === 'profile'
  ) {
    return 'ProfilePage'
  }

  if (segments.length === 0) return 'WebSite'

  const isContentHub =
    ['articles', 'notes', 'projects'].includes(firstSegment) &&
    (segments.length === 1 || segments[1] === 'page')

  if (
    isContentHub ||
    ['archive', 'category', 'tag'].includes(firstSegment) ||
    router?.route === '/page/[page]'
  ) {
    return 'CollectionPage'
  }

  if (
    String(page?.type || '').toLowerCase() === 'post' ||
    ['article', 'blogpost', 'note', 'project'].includes(contentType)
  ) {
    return 'BlogPosting'
  }

  return 'WebSite'
}

export const getPagePolicy = (props = {}, router = {}) => {
  const page = getPage(props)
  const paths = getPolicyPaths(props, router)
  const explicitNoIndex = asBoolean(props?.noIndex) || hasNoIndexFlag(page)
  const protectedRoute = paths.some(path => {
    const segments = getSegments(path)
    return (
      isSearchPath(path) ||
      isFeedPath(path) ||
      segments.some(segment => NOINDEX_SEGMENTS.has(segment))
    )
  })
  const tagRoute = paths.some(isTagPath)
  const thinTag = tagRoute && getTagPostCount(props) < getTagThreshold(props)
  const noIndex = explicitNoIndex || protectedRoute || thinTag

  return {
    index: !noIndex,
    noIndex,
    robots: noIndex
      ? 'noindex, follow'
      : 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
    structuredDataType: getStructuredDataType(props, router)
  }
}

export const shouldIndexPage = (props = {}, router = {}) =>
  getPagePolicy(props, router).index
