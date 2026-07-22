const fs = require('fs')
const os = require('os')
const path = require('path')
const {
  extractIdFromInput,
  normalizeId,
  sha256,
  stableStringify,
  writeText
} = require('../../../scripts/editorial/utils')

describe('editorial/utils', () => {
  test('normalizes Notion ids with or without dashes', () => {
    expect(normalizeId('123e4567e89b12d3a456426614174000')).toBe(
      '123e4567-e89b-12d3-a456-426614174000'
    )
    expect(normalizeId('123e4567-e89b-12d3-a456-426614174000')).toBe(
      '123e4567-e89b-12d3-a456-426614174000'
    )
  })

  test('extracts Notion id from URL-like input', () => {
    expect(
      extractIdFromInput(
        'https://notion.so/Draft-123e4567e89b12d3a456426614174000?pvs=4'
      )
    ).toBe('123e4567-e89b-12d3-a456-426614174000')
  })

  test('stable stringify makes object key ordering deterministic', () => {
    expect(stableStringify({ b: 2, a: 1 })).toBe(
      stableStringify({ a: 1, b: 2 })
    )
    expect(sha256({ b: 2, a: 1 })).toBe(sha256({ a: 1, b: 2 }))
  })

  test('writes markdown backups without changing their bytes', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'editorial-text-'))
    const file = path.join(dir, 'draft.md')

    writeText(file, 'draft without trailing newline')

    expect(fs.readFileSync(file, 'utf8')).toBe('draft without trailing newline')
  })
})
