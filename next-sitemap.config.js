const { loadEnvConfig } = require('@next/env')

loadEnvConfig(__dirname, false)

const BLOG = require('./blog.config')

/**
 * 通常没啥用，sitemap交给 /pages/sitemap.xml.js 动态生成
 */
module.exports = {
  siteUrl: BLOG.LINK,
  changefreq: 'daily',
  priority: 0.7,
  generateRobotsTxt: true,
  sitemapSize: 7000,
  outDir: process.env.EXPORT === 'true' ? 'out' : 'public',
  // Property-aware content URLs are emitted by pages/sitemap.xml.js. Keep
  // route-manifest generation from reintroducing utility and thin-tag pages.
  exclude: [
    '/404',
    '/search',
    '/search/*',
    '/tag',
    '/tag/*',
    '/feed',
    '/rss/*',
    '/subscribe-confirm',
    '/preferences',
    '/unsubscribe',
    '/sitemap.xml'
  ]
  // ...other options
  // https://github.com/iamvishnusankar/next-sitemap#configuration-options
}
