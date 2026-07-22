import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { getPagePolicy } from '@/lib/seo/page-policy'
import { loadExternalResource } from '@/lib/utils'
import {
  buildCanonicalUrl,
  buildFeedUrls,
  isAbsoluteHttpUrl,
  toAbsoluteImageUrl
} from '@/lib/utils/seo-url'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect } from 'react'

const SOCIAL_LINK_KEYS = [
  'CONTACT_GITHUB',
  'CONTACT_TWITTER',
  'CONTACT_LINKEDIN',
  'CONTACT_INSTAGRAM',
  'CONTACT_YOUTUBE',
  'CONTACT_TELEGRAM',
  'CONTACT_WEIBO',
  'CONTACT_BILIBILI',
  'CONTACT_XIAOHONGSHU',
  'CONTACT_ZHISHIXINGQIU',
  'CONTACT_WEHCHAT_PUBLIC',
  'FACEBOOK_PAGE'
]

const getRouteLocale = router => {
  if (!router?.locale || router.locale === router.defaultLocale) return ''
  return router.locale
}

const getCanonicalPath = (meta, router, post) =>
  router?.asPath || post?.href || post?.slug || meta?.slug || ''

const getFeedScope = (props, router) => {
  if (router?.route?.startsWith('/category/') && props?.category) {
    return `category/${encodeURIComponent(props.category)}`
  }

  const path = String(router?.asPath || props?.post?.slug || '')
    .split(/[?#]/)[0]
    .split('/')
    .filter(Boolean)
  const locale = getRouteLocale(router)
  if (locale && path[0] === locale) path.shift()

  return path[0]?.toLowerCase() === 'notes' ? 'notes' : ''
}

export const getSocialLinks = NOTION_CONFIG =>
  Array.from(
    new Set(
      SOCIAL_LINK_KEYS.map(key => siteConfig(key, null, NOTION_CONFIG)).filter(
        isAbsoluteHttpUrl
      )
    )
  )

/**
 * Page-wide SEO metadata. This component is mounted once from _app.
 */
const SEO = props => {
  const { children, siteInfo, post, NOTION_CONFIG } = props
  const router = useRouter()
  const { locale: localeText } = useGlobal() || {}
  const meta = getSEOMeta(props, router, localeText)
  const pagePolicy = getPagePolicy(
    {
      ...props,
      canonicalPath: getCanonicalPath(meta, router, post)
    },
    router
  )
  const baseUrl =
    siteConfig('LINK', siteInfo?.link, NOTION_CONFIG) || siteInfo?.link
  const subPath = siteConfig('SUB_PATH', '', NOTION_CONFIG) || ''
  const routeLocale = getRouteLocale(router)
  const canonicalUrl = buildCanonicalUrl({
    baseUrl,
    subPath,
    locale: routeLocale,
    path: getCanonicalPath(meta, router, post)
  })
  const siteUrl = buildCanonicalUrl({
    baseUrl,
    subPath,
    locale: routeLocale
  })
  const image = toAbsoluteImageUrl(meta?.image, {
    baseUrl,
    subPath,
    fallback: siteInfo?.pageCover || '/bg_image.jpg'
  })
  const logoUrl = toAbsoluteImageUrl(siteInfo?.icon, {
    baseUrl,
    subPath,
    fallback: '/favicon.png'
  })
  const feedUrls = buildFeedUrls({
    baseUrl,
    subPath,
    scope: getFeedScope(props, router)
  })
  const webFontUrl = siteConfig('FONT_URL')

  useEffect(() => {
    loadExternalResource(
      'https://cdnjs.cloudflare.com/ajax/libs/webfont/1.6.28/webfontloader.js',
      'js'
    ).then(() => {
      const WebFont = window?.WebFont
      if (WebFont) {
        WebFont.load({
          custom: {
            urls: webFontUrl
          }
        })
      }
    })
  }, [webFontUrl])

  const KEYWORDS = siteConfig('KEYWORDS')
  const keywords =
    post?.tags?.length > 0 ? post.tags.join(',') : meta?.tags || KEYWORDS
  const TITLE = siteConfig('TITLE')
  const title = meta?.title || TITLE
  const description = meta?.description || siteInfo?.description || ''
  const lang = String(siteConfig('LANG') || '').replace('-', '_')
  const category = meta?.category || KEYWORDS
  const favicon = siteConfig('BLOG_FAVICON', null, NOTION_CONFIG)
  const BACKGROUND_DARK = siteConfig('BACKGROUND_DARK', '', NOTION_CONFIG)
  const SEO_BAIDU_SITE_VERIFICATION = siteConfig(
    'SEO_BAIDU_SITE_VERIFICATION',
    null,
    NOTION_CONFIG
  )
  const SEO_GOOGLE_SITE_VERIFICATION = siteConfig(
    'SEO_GOOGLE_SITE_VERIFICATION',
    null,
    NOTION_CONFIG
  )
  const COMMENT_WEBMENTION_ENABLE = siteConfig(
    'COMMENT_WEBMENTION_ENABLE',
    null,
    NOTION_CONFIG
  )
  const COMMENT_WEBMENTION_HOSTNAME = siteConfig(
    'COMMENT_WEBMENTION_HOSTNAME',
    null,
    NOTION_CONFIG
  )
  const COMMENT_WEBMENTION_AUTH = siteConfig(
    'COMMENT_WEBMENTION_AUTH',
    null,
    NOTION_CONFIG
  )
  const ANALYTICS_BUSUANZI_ENABLE = siteConfig(
    'ANALYTICS_BUSUANZI_ENABLE',
    null,
    NOTION_CONFIG
  )
  const FACEBOOK_PAGE = siteConfig('FACEBOOK_PAGE', null, NOTION_CONFIG)
  const AUTHOR = siteConfig('AUTHOR')
  const BIO = siteConfig('BIO')
  const socialLinks = getSocialLinks(NOTION_CONFIG)
  const structuredData = generateStructuredData({
    meta,
    siteInfo,
    url: canonicalUrl,
    siteUrl,
    image,
    logoUrl,
    author: AUTHOR,
    bio: BIO,
    sameAs: socialLinks,
    type: pagePolicy.structuredDataType
  })
  const isArticle = pagePolicy.structuredDataType === 'BlogPosting'
  const ogType = isArticle ? 'article' : 'website'

  return (
    <Head>
      <title>{title}</title>
      <link key='canonical' rel='canonical' href={canonicalUrl} />
      <link rel='icon' href={favicon} />
      <link
        rel='alternate'
        type='application/rss+xml'
        title={`${siteInfo?.title || title} RSS`}
        href={feedUrls.rss}
      />
      <link
        rel='alternate'
        type='application/atom+xml'
        title={`${siteInfo?.title || title} Atom`}
        href={feedUrls.atom}
      />
      <link
        rel='alternate'
        type='application/feed+json'
        title={`${siteInfo?.title || title} JSON Feed`}
        href={feedUrls.json}
      />
      <meta name='theme-color' content={BACKGROUND_DARK} />
      <meta
        name='viewport'
        content='width=device-width, initial-scale=1.0, maximum-scale=5.0, minimum-scale=1.0'
      />
      <meta name='robots' content={pagePolicy.robots} />
      <meta charSet='UTF-8' />
      <meta name='format-detection' content='telephone=no' />
      <meta name='mobile-web-app-capable' content='yes' />
      <meta name='apple-mobile-web-app-capable' content='yes' />
      <meta name='apple-mobile-web-app-status-bar-style' content='default' />
      <meta name='apple-mobile-web-app-title' content={title} />

      {SEO_GOOGLE_SITE_VERIFICATION && (
        <meta
          name='google-site-verification'
          content={SEO_GOOGLE_SITE_VERIFICATION}
        />
      )}
      {SEO_BAIDU_SITE_VERIFICATION && (
        <meta
          name='baidu-site-verification'
          content={SEO_BAIDU_SITE_VERIFICATION}
        />
      )}

      <meta name='keywords' content={keywords} />
      <meta name='description' content={description} />
      <meta name='author' content={AUTHOR} />
      <meta name='generator' content='NotionNext' />
      <meta httpEquiv='content-language' content={siteConfig('LANG')} />
      <meta name='geo.region' content={siteConfig('GEO_REGION', 'CN')} />
      <meta name='geo.country' content={siteConfig('GEO_COUNTRY', 'CN')} />

      <meta property='og:locale' content={lang} />
      <meta property='og:title' content={title} />
      <meta property='og:description' content={description} />
      <meta property='og:url' content={canonicalUrl} />
      <meta property='og:image' content={image} />
      <meta property='og:image:width' content='1200' />
      <meta property='og:image:height' content='630' />
      <meta property='og:image:alt' content={title} />
      <meta property='og:site_name' content={siteConfig('TITLE')} />
      <meta property='og:type' content={ogType} />

      <meta name='twitter:card' content='summary_large_image' />
      <meta
        name='twitter:site'
        content={siteConfig('TWITTER_SITE', '@NotionNext')}
      />
      <meta
        name='twitter:creator'
        content={siteConfig('TWITTER_CREATOR', '@NotionNext')}
      />
      <meta name='twitter:title' content={title} />
      <meta name='twitter:description' content={description} />
      <meta name='twitter:image' content={image} />
      <meta name='twitter:image:alt' content={title} />

      {COMMENT_WEBMENTION_ENABLE && (
        <>
          <link
            rel='webmention'
            href={`https://webmention.io/${COMMENT_WEBMENTION_HOSTNAME}/webmention`}
          />
          <link
            rel='pingback'
            href={`https://webmention.io/${COMMENT_WEBMENTION_HOSTNAME}/xmlrpc`}
          />
          {COMMENT_WEBMENTION_AUTH && (
            <link href={COMMENT_WEBMENTION_AUTH} rel='me' />
          )}
        </>
      )}

      {ANALYTICS_BUSUANZI_ENABLE && (
        <meta name='referrer' content='no-referrer-when-downgrade' />
      )}

      {isArticle && (
        <>
          <meta property='article:published_time' content={meta.publishDay} />
          <meta property='article:modified_time' content={meta.lastEditedDay} />
          <meta property='article:author' content={AUTHOR} />
          <meta property='article:section' content={category} />
          <meta property='article:tag' content={keywords} />
          {FACEBOOK_PAGE && (
            <meta property='article:publisher' content={FACEBOOK_PAGE} />
          )}
        </>
      )}

      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c')
        }}
      />

      <link rel='dns-prefetch' href='//fonts.googleapis.com' />
      <link rel='dns-prefetch' href='//www.google-analytics.com' />
      <link rel='dns-prefetch' href='//www.googletagmanager.com' />
      <link
        rel='preconnect'
        href='https://fonts.gstatic.com'
        crossOrigin='anonymous'
      />

      {children}
    </Head>
  )
}

const compactObject = value =>
  Object.fromEntries(
    Object.entries(value).filter(
      ([, item]) => item !== undefined && item !== ''
    )
  )

export const generateStructuredData = ({
  meta,
  siteInfo,
  url,
  siteUrl,
  image,
  logoUrl,
  author,
  bio,
  sameAs = [],
  type = 'WebSite'
}) => {
  const person = compactObject({
    '@type': 'Person',
    name: author,
    description: bio,
    url: type === 'ProfilePage' ? url : siteUrl,
    image: logoUrl,
    sameAs: sameAs.length > 0 ? sameAs : undefined
  })
  const publisher = compactObject({
    '@type': 'Organization',
    name: siteInfo?.title,
    url: siteUrl,
    logo: logoUrl
      ? {
          '@type': 'ImageObject',
          url: logoUrl
        }
      : undefined
  })
  const webSiteReference = compactObject({
    '@type': 'WebSite',
    '@id': siteUrl ? `${siteUrl}#website` : undefined,
    name: siteInfo?.title,
    url: siteUrl
  })

  if (type === 'BlogPosting') {
    return compactObject({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: meta?.title,
      description: meta?.description,
      image,
      url,
      datePublished: meta?.publishDay,
      dateModified: meta?.lastEditedDay || meta?.publishDay,
      author: person,
      publisher,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': url
      },
      keywords: Array.isArray(meta?.tags) ? meta.tags.join(', ') : meta?.tags,
      articleSection: meta?.category
    })
  }

  if (type === 'CollectionPage') {
    return compactObject({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: meta?.title,
      description: meta?.description,
      url,
      image,
      isPartOf: webSiteReference
    })
  }

  if (type === 'ProfilePage') {
    return compactObject({
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      name: meta?.title,
      description: meta?.description || bio,
      url,
      image,
      isPartOf: webSiteReference,
      mainEntity: person
    })
  }

  return compactObject({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': siteUrl ? `${siteUrl}#website` : undefined,
    name: siteInfo?.title,
    description: siteInfo?.description,
    url: siteUrl,
    image,
    author: person,
    publisher
  })
}

/**
 * Resolve route-specific title and content metadata without changing post slugs.
 */
export const getSEOMeta = (props, router, locale = {}) => {
  const { post, siteInfo, tag, category, page } = props
  const keyword = router?.query?.s || router?.query?.keyword
  const nav = locale?.NAV || {}
  const common = locale?.COMMON || {}
  const siteTitle = siteInfo?.title || siteConfig('TITLE')
  const siteDescription = siteInfo?.description || ''
  const siteImage = siteInfo?.pageCover
  const pathSegments = String(router?.asPath || router?.route || '')
    .split(/[?#]/)[0]
    .split('/')
    .filter(Boolean)
  if (router?.locale && pathSegments[0] === router.locale) {
    pathSegments.shift()
  }
  const contentHub = pathSegments.length === 1 ? pathSegments[0] : ''

  if (contentHub === 'notes' || contentHub === 'projects') {
    const fallbackTitle = contentHub === 'notes' ? 'Notes' : 'Projects'
    return {
      title: (post?.title || fallbackTitle) + ' | ' + siteTitle,
      description: post?.summary || siteDescription,
      image: post?.pageCoverThumbnail || siteImage,
      slug: contentHub,
      type: 'website'
    }
  }

  switch (router?.route) {
    case '/':
      return {
        title: `${siteTitle} | ${siteDescription}`,
        description: siteDescription,
        image: siteImage,
        slug: '',
        type: 'website'
      }
    case '/archive':
      return {
        title: `${nav.ARCHIVE || 'Archive'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: 'archive',
        type: 'website'
      }
    case '/page/[page]':
      return {
        title: `${page} | Page | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: `page/${page}`,
        type: 'website'
      }
    case '/category/[category]':
      return {
        title: `${category} | ${common.CATEGORY || 'Category'} | ${siteTitle}`,
        description: siteDescription,
        slug: `category/${category}`,
        image: siteImage,
        type: 'website'
      }
    case '/category/[category]/page/[page]':
      return {
        title: `${category} | ${common.CATEGORY || 'Category'} | ${siteTitle}`,
        description: siteDescription,
        slug: `category/${category}/page/${page}`,
        image: siteImage,
        type: 'website'
      }
    case '/tag/[tag]':
      return {
        title: `${tag} | ${common.TAGS || 'Tags'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: `tag/${tag}`,
        type: 'website'
      }
    case '/tag/[tag]/page/[page]':
      return {
        title: `${tag} | ${common.TAGS || 'Tags'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: `tag/${tag}/page/${page}`,
        type: 'website'
      }
    case '/search':
      return {
        title: `${keyword || ''}${keyword ? ' | ' : ''}${nav.SEARCH || 'Search'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: 'search',
        type: 'website'
      }
    case '/search/[keyword]':
      return {
        title: `${keyword || ''}${keyword ? ' | ' : ''}${nav.SEARCH || 'Search'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: `search/${keyword || ''}`,
        type: 'website'
      }
    case '/search/[keyword]/page/[page]':
      return {
        title: `${keyword || ''}${keyword ? ' | ' : ''}${nav.SEARCH || 'Search'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: `search/${keyword || ''}/page/${page}`,
        type: 'website'
      }
    case '/404':
      return {
        title: `${siteTitle} | ${nav.PAGE_NOT_FOUND || 'Page not found'}`,
        description: siteDescription,
        image: siteImage,
        slug: '404',
        type: 'website'
      }
    case '/tag':
      return {
        title: `${common.TAGS || 'Tags'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: 'tag',
        type: 'website'
      }
    case '/category':
      return {
        title: `${common.CATEGORY || 'Category'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: 'category',
        type: 'website'
      }
    default:
      return {
        title: post ? `${post.title} | ${siteTitle}` : `${siteTitle} | loading`,
        description: post?.summary || siteDescription,
        type: post?.type,
        slug: post?.href || post?.slug,
        image: post?.pageCoverThumbnail || siteImage,
        publishDay: post?.publishDay,
        lastEditedDay: post?.lastEditedDay,
        category: Array.isArray(post?.category)
          ? post.category[0]
          : post?.category,
        tags: post?.tags
      }
  }
}

export default SEO
