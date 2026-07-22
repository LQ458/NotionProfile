const { modeInstructions } = require('../../../scripts/editorial/providers')

describe('editorial/providers', () => {
  test('adds AI safety specific formalization guidance', () => {
    const instructions = modeInstructions('ai-safety-note')
    expect(instructions).toContain('threat model')
    expect(instructions).toContain('falsifiers')
    expect(instructions).toContain('source-grounded')
  })

  test('falls back to technical blog guidance for unknown modes', () => {
    const instructions = modeInstructions('unknown-mode')
    expect(instructions).toContain('technical readers')
  })
})
