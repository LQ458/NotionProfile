const {
  assertSitemapXml,
  createCaptureResponse
} = require('../../scripts/generate-static-sitemap')

describe('static sitemap response capture', () => {
  test('captures the dynamic sitemap response without changing XML', () => {
    const res = createCaptureResponse()
    res.setHeader('Content-Type', 'text/xml')
    res.write('<?xml version="1.0"?><urlset>')
    res.end('<url><loc>https://example.com/</loc></url></urlset>')

    expect(res.getHeader('content-type')).toBe('text/xml')
    expect(() => assertSitemapXml(res.getBody())).not.toThrow()
  })

  test('rejects an empty or generic sitemap response', () => {
    expect(() => assertSitemapXml('<html></html>')).toThrow(
      'valid URL set'
    )
  })
})
