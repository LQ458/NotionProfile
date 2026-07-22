const crypto = require('crypto')

const VERSION_PREFIX = 'md:v1:'

function normalizePageId(input) {
  const match = String(input || '').match(/[0-9a-fA-F]{32}/) ||
    String(input || '').match(/[0-9a-fA-F-]{36}/)
  if (!match) throw new Error(`Cannot parse Notion page ID: ${input}`)
  const compact = match[0].replace(/-/g, '').toLowerCase()
  if (compact.length !== 32) throw new Error(`Invalid Notion page ID: ${input}`)
  return [
    compact.slice(0, 8),
    compact.slice(8, 12),
    compact.slice(12, 16),
    compact.slice(16, 20),
    compact.slice(20)
  ].join('-')
}

function normalizeMarkdown(markdown) {
  return String(markdown || '').replace(/\r\n/g, '\n').replace(/\s+$/, '')
}

function contentVersion(markdown) {
  const hash = crypto
    .createHash('sha256')
    .update(normalizeMarkdown(markdown))
    .digest('hex')
  return `${VERSION_PREFIX}${hash}`
}

function versionMatches(markdown, storedVersion) {
  return contentVersion(markdown) === String(storedVersion || '')
}

module.exports = {
  VERSION_PREFIX,
  contentVersion,
  normalizeMarkdown,
  normalizePageId,
  versionMatches
}
