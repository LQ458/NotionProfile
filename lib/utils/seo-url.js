const ABSOLUTE_HTTP_URL = /^(https?:)?\/\//i

const trimSlashes = value => String(value || '').replace(/^\/+|\/+$/g, '')

const splitPath = value => trimSlashes(value).split('/').filter(Boolean)

const appendPath = (url, value) => {
  const segments = splitPath(value)
  if (segments.length === 0) return

  const currentSegments = splitPath(url.pathname)
  const alreadyEndsWith = segments.every(
    (segment, index) =>
      currentSegments[currentSegments.length - segments.length + index] ===
      segment
  )

  if (!alreadyEndsWith) {
    url.pathname = `/${currentSegments.concat(segments).join('/')}`
  }
}

const stripKnownPrefix = (pathname, rootPathname, subPath, locale) => {
  const segments = splitPath(pathname)
  const candidates = [
    splitPath(rootPathname),
    splitPath(subPath).concat(splitPath(locale)),
    splitPath(locale)
  ].filter(candidate => candidate.length > 0)

  const prefix = candidates.find(candidate =>
    candidate.every((segment, index) => segments[index] === segment)
  )

  return prefix ? segments.slice(prefix.length).join('/') : segments.join('/')
}

const removeTrailingSlash = url => {
  if (url.pathname !== '/') {
    url.pathname = url.pathname.replace(/\/+$/, '')
  }
  return url
}

export const isAbsoluteHttpUrl = value =>
  typeof value === 'string' && ABSOLUTE_HTTP_URL.test(value.trim())

export const normalizeSiteUrl = (baseUrl, subPath = '') => {
  if (typeof baseUrl !== 'string' || !baseUrl.trim()) return ''

  try {
    const normalizedBaseUrl = baseUrl.trim().startsWith('//')
      ? `https:${baseUrl.trim()}`
      : baseUrl.trim()
    const url = new URL(normalizedBaseUrl)
    url.search = ''
    url.hash = ''
    appendPath(url, subPath)
    return removeTrailingSlash(url).toString().replace(/\/$/, '')
  } catch (error) {
    return ''
  }
}

/**
 * Build a public URL under the configured site root, optional deployment
 * sub-path, and locale. Relative paths are always resolved inside that root.
 */
export const buildAbsoluteUrl = ({
  baseUrl,
  subPath = '',
  locale = '',
  path = ''
} = {}) => {
  const normalizedSiteUrl = normalizeSiteUrl(baseUrl, subPath)
  if (!normalizedSiteUrl) return ''

  const rootUrl = new URL(normalizedSiteUrl)
  appendPath(rootUrl, locale)

  if (path === undefined || path === null || String(path).trim() === '') {
    return removeTrailingSlash(rootUrl).toString().replace(/\/$/, '')
  }

  const rawPath = String(path).trim()
  if (isAbsoluteHttpUrl(rawPath)) {
    try {
      const absoluteUrl = rawPath.startsWith('//')
        ? new URL(`${rootUrl.protocol}${rawPath}`)
        : new URL(rawPath)
      return removeTrailingSlash(absoluteUrl).toString().replace(/\/$/, '')
    } catch (error) {
      return ''
    }
  }

  const referenceUrl = new URL(rawPath, 'https://seo-url.local')
  const relativePath = stripKnownPrefix(
    referenceUrl.pathname,
    rootUrl.pathname,
    subPath,
    locale
  )
  const result = new URL(
    relativePath || '.',
    `${rootUrl.toString().replace(/\/$/, '')}/`
  )
  result.search = referenceUrl.search
  result.hash = referenceUrl.hash

  return removeTrailingSlash(result).toString().replace(/\/$/, '')
}

export const buildCanonicalUrl = options => {
  const absoluteUrl = buildAbsoluteUrl(options)
  if (!absoluteUrl) return ''

  const canonicalUrl = new URL(absoluteUrl)
  canonicalUrl.search = ''
  canonicalUrl.hash = ''
  return removeTrailingSlash(canonicalUrl).toString().replace(/\/$/, '')
}

export const toAbsoluteImageUrl = (value, options = {}) => {
  const image = typeof value === 'string' ? value.trim() : ''
  const fallback = options.fallback || '/bg_image.jpg'
  const candidate = image && image !== 'undefined' ? image : fallback

  return buildAbsoluteUrl({
    ...options,
    path: candidate
  })
}

export const isSameSiteUrl = (value, baseUrl) => {
  if (!isAbsoluteHttpUrl(value)) return true

  try {
    const normalizedValue = value.trim().startsWith('//')
      ? `https:${value.trim()}`
      : value.trim()
    return new URL(normalizedValue).hostname === new URL(baseUrl).hostname
  } catch (error) {
    return false
  }
}

export const buildFeedUrls = ({
  baseUrl,
  subPath = '',
  locale = '',
  scope = ''
} = {}) => {
  const feedPath = ['rss', trimSlashes(scope)].filter(Boolean).join('/')
  const build = filename =>
    buildAbsoluteUrl({
      baseUrl,
      subPath,
      locale,
      path: `${feedPath}/${filename}`
    })

  return {
    rss: build('feed.xml'),
    atom: build('atom.xml'),
    json: build('feed.json')
  }
}
