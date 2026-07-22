const fs = require('fs')
const os = require('os')
const path = require('path')
const {
  adaptPrinciples,
  formatPrinciplesForPrompt,
  loadWritingPrinciples
} = require('../../../scripts/editorial/writing-principles')

describe('editorial/writing-principles', () => {
  test('adapts principles into workflow constraints', () => {
    const summary = adaptPrinciples('# Writing Principles\nDo not ask AI to extend.')
    expect(summary.join(' ')).toContain('Preserve')
    expect(summary.join(' ')).toContain('Do not add new ideas')
    expect(summary.join(' ')).toContain('organization support')
  })

  test('loads an explicit principles file and formats it for prompts', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'writing-principles-'))
    const file = path.join(dir, 'principles.md')
    fs.writeFileSync(file, '# Writing Principles\nThe best writing should feel like talking.')

    const principles = loadWritingPrinciples(file)
    expect(principles.found).toBe(true)
    expect(principles.path).toBe(file)
    expect(formatPrinciplesForPrompt(principles)).toContain('- Preserve')
  })
})
