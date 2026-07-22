const {
  contentVersion,
  normalizeMarkdown,
  normalizePageId,
  versionMatches
} = require('../../../scripts/translate/sync-state')

describe('bilingual sync versions', () => {
  test('normalizes line endings and trailing whitespace', () => {
    expect(normalizeMarkdown('hello\r\nworld\n\n')).toBe('hello\nworld')
  })

  test('produces deterministic md:v1 versions', () => {
    const version = contentVersion('hello')
    expect(version).toMatch(/^md:v1:[a-f0-9]{64}$/)
    expect(contentVersion('hello')).toBe(version)
    expect(versionMatches('hello\n', version)).toBe(true)
    expect(versionMatches('changed', version)).toBe(false)
  })

  test('normalizes page IDs and URLs', () => {
    expect(normalizePageId('1561d487a2a181d8888cdda64b03ecfb')).toBe(
      '1561d487-a2a1-81d8-888c-dda64b03ecfb'
    )
    expect(
      normalizePageId(
        'https://www.notion.so/About-1561d487a2a181d8888cdda64b03ecfb'
      )
    ).toBe('1561d487-a2a1-81d8-888c-dda64b03ecfb')
  })
})
