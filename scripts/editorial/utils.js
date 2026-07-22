const crypto = require('crypto')
const fs = require('fs')
const path = require('path')

function normalizeId(id) {
  const stripped = String(id || '').replace(/-/g, '')
  if (!/^[0-9a-fA-F]{32}$/.test(stripped)) {
    throw new Error(`Invalid Notion id: ${id}`)
  }
  return `${stripped.slice(0, 8)}-${stripped.slice(8, 12)}-${stripped.slice(12, 16)}-${stripped.slice(16, 20)}-${stripped.slice(20)}`
}

function extractIdFromInput(input) {
  if (!input) throw new Error('Missing Notion page id or URL')
  const value = String(input)
  const match =
    value.match(/[0-9a-fA-F]{32}/) || value.match(/[0-9a-fA-F-]{36}/)
  if (!match) throw new Error(`Could not parse Notion id from: ${input}`)
  return normalizeId(match[0])
}

function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  return `{${Object.keys(value)
    .sort()
    .map(key => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
    .join(',')}}`
}

function sha256(value) {
  const input = typeof value === 'string' ? value : stableStringify(value)
  return crypto.createHash('sha256').update(input).digest('hex')
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function writeJson(file, data) {
  ensureDir(path.dirname(file))
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)
}

function readText(file) {
  return fs.readFileSync(file, 'utf8')
}

function writeText(file, data) {
  ensureDir(path.dirname(file))
  fs.writeFileSync(file, data)
}

function nowRunId(date = new Date()) {
  return date.toISOString().replace(/[:.]/g, '-')
}

function redactSecret(value) {
  if (!value) return ''
  const str = String(value)
  if (str.length <= 8) return '[redacted]'
  return `${str.slice(0, 3)}...[redacted]...${str.slice(-3)}`
}

module.exports = {
  ensureDir,
  extractIdFromInput,
  normalizeId,
  nowRunId,
  readJson,
  readText,
  redactSecret,
  sha256,
  stableStringify,
  writeJson,
  writeText
}
