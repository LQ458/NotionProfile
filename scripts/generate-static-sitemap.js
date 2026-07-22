const fs = require('node:fs')
const path = require('node:path')

function createCaptureResponse() {
  let body = ''
  const headers = new Map()

  return {
    setHeader(name, value) {
      headers.set(String(name).toLowerCase(), value)
    },
    getHeader(name) {
      return headers.get(String(name).toLowerCase())
    },
    write(chunk) {
      body += String(chunk || '')
    },
    end(chunk) {
      if (chunk) body += String(chunk)
    },
    getBody() {
      return body
    }
  }
}

function assertSitemapXml(xml) {
  if (!xml.includes('<urlset') || !xml.includes('<loc>')) {
    throw new Error('Compiled sitemap route did not return a valid URL set')
  }
}

async function generateStaticSitemap({ rootDir = process.cwd() } = {}) {
  const { loadEnvConfig } = require('@next/env')
  loadEnvConfig(rootDir, false)

  const modulePath = path.join(
    rootDir,
    '.next',
    'server',
    'pages',
    'sitemap.xml.js'
  )
  if (!fs.existsSync(modulePath)) {
    throw new Error(`Compiled sitemap route not found: ${modulePath}`)
  }

  const sitemapModule = await require(modulePath)
  if (typeof sitemapModule.getServerSideProps !== 'function') {
    throw new Error('Compiled sitemap route has no getServerSideProps export')
  }

  const res = createCaptureResponse()
  await sitemapModule.getServerSideProps({ res })
  const xml = res.getBody()
  assertSitemapXml(xml)

  const outputPath = path.join(rootDir, 'out', 'sitemap.xml')
  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, xml)
  console.log(`[sitemap] Wrote property-aware static sitemap to ${outputPath}`)
  return outputPath
}

if (require.main === module) {
  generateStaticSitemap()
    .then(() => process.exit(0))
    .catch(error => {
      console.error(
        '[sitemap] Static sitemap generation failed:',
        error.message
      )
      process.exit(1)
    })
}

module.exports = {
  assertSitemapXml,
  createCaptureResponse,
  generateStaticSitemap
}
