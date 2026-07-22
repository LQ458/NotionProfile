import BLOG from '@/blog.config'
import { siteConfig } from '@/lib/config'
import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import {
  buildSitemapFields,
  getUniqueSitemapFields
} from '@/lib/utils/sitemap.xml'
import { extractLangId, extractLangPrefix } from '@/lib/utils/pageId'
import { getServerSideSitemap } from 'next-sitemap'

export const getServerSideProps = async ctx => {
  let fields = []
  const siteIds = BLOG.NOTION_PAGE_ID.split(',')

  for (const configuredSiteId of siteIds) {
    const pageId = extractLangId(configuredSiteId)
    const locale = extractLangPrefix(configuredSiteId)
    const siteData = await fetchGlobalAllData({
      pageId,
      from: 'sitemap.xml'
    })
    const link = siteConfig(
      'LINK',
      siteData?.siteInfo?.link,
      siteData?.NOTION_CONFIG
    )
    const subPath = siteConfig(
      'SUB_PATH',
      BLOG.SUB_PATH,
      siteData?.NOTION_CONFIG
    )
    fields = fields.concat(
      generateLocalesSitemap(link, siteData?.allPages, locale, subPath)
    )
  }

  fields = getUniqueFields(fields)

  ctx.res.setHeader(
    'Cache-Control',
    'public, max-age=3600, stale-while-revalidate=59'
  )
  return getServerSideSitemap(ctx, fields)
}

export function generateLocalesSitemap(link, allPages, locale, subPath = '') {
  return buildSitemapFields({
    baseUrl: link,
    subPath,
    allPages,
    locale
  })
}

export function getUniqueFields(fields) {
  return getUniqueSitemapFields(fields)
}

export default function Sitemap() {
  return null
}
