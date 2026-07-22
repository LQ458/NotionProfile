const fs = require('fs')
const os = require('os')
const path = require('path')
const {
  beginCreateAttempt,
  collectCreateBlockers,
  parseArgs,
  verifyCreatedMarkdown
} = require('../../../scripts/editorial/index')
const { sha256 } = require('../../../scripts/editorial/utils')

describe('editorial/index arguments', () => {
  test('parses content type and audience without changing positional inputs', () => {
    expect(
      parseArgs([
        'formalize',
        'run-id',
        '--mode',
        'ai-safety-note',
        '--content-type',
        'Research',
        '--audience',
        'AI safety readers'
      ])
    ).toEqual({
      _: ['formalize', 'run-id'],
      flags: {
        mode: 'ai-safety-note',
        'content-type': 'Research',
        audience: 'AI safety readers'
      }
    })
  })

  test('treats apply as a boolean without consuming the workspace id', () => {
    expect(parseArgs(['create-page', '--apply', 'run-id'])).toEqual({
      _: ['create-page', 'run-id'],
      flags: { apply: true }
    })
  })

  test('rejects a value supplied to the apply flag', () => {
    expect(() =>
      parseArgs(['create-page', 'run-id', '--apply', 'false'])
    ).toThrow('does not accept a value')
  })
})

describe('editorial/create-page safety', () => {
  test('locks a workspace before a create request and refuses a retry', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'editorial-create-'))
    const details = {
      contentType: 'Research',
      expectedMarkdown: '# Formalized\n',
      parent: { type: 'data_source_id', data_source_id: 'database-1' },
      sourcePageId: 'source-1',
      title: 'Formalized'
    }

    const manifest = beginCreateAttempt(dir, { run_id: 'run-1' }, details)

    expect(manifest.status).toBe('creating_unconfirmed')
    expect(
      JSON.parse(fs.readFileSync(path.join(dir, 'create.lock.json'), 'utf8'))
        .formalized_hash
    ).toBe(sha256(details.expectedMarkdown))
    expect(() => beginCreateAttempt(dir, { run_id: 'run-1' }, details)).toThrow(
      'will not issue another create request'
    )
  })

  test('blocks creation when local draft changed after intake', () => {
    const draft = '# Local edit\n'
    const blockers = collectCreateBlockers({
      draft,
      source: {
        markdown_hash: sha256('# Intake copy\n'),
        markdown_truncated: false,
        unknown_block_ids: []
      },
      validation: { ok: true, issues: [] }
    })

    expect(blockers).toContain(
      'local draft.md changed after intake; edit Notion and run intake again'
    )
  })

  test('accepts a normalized lossless Notion round trip', () => {
    expect(
      verifyCreatedMarkdown('# Title  \r\n\r\nBody\n', {
        markdown: '# Title\n\nBody\n',
        truncated: false,
        unknown_block_ids: []
      }).ok
    ).toBe(true)
  })

  test.each([
    [
      'truncated export',
      { markdown: '# Title\n', truncated: true, unknown_block_ids: [] },
      'created_markdown_truncated'
    ],
    [
      'unknown blocks',
      {
        markdown: '# Title\n',
        truncated: false,
        unknown_block_ids: ['block-1']
      },
      'created_unknown_blocks'
    ],
    [
      'content loss',
      { markdown: '# Title\n', truncated: false, unknown_block_ids: [] },
      'created_markdown_mismatch'
    ]
  ])('rejects %s after creation', (_label, result, expectedCode) => {
    const verification = verifyCreatedMarkdown('# Title\n\nBody\n', result)

    expect(verification.ok).toBe(false)
    expect(verification.issues.map(issue => issue.code)).toContain(expectedCode)
  })
})
