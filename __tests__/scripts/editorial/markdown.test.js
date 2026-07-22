const fs = require('fs')
const os = require('os')
const path = require('path')
const {
  buildReview,
  extractRefMarkers,
  findMissingProtectedRegions,
  findNewExternalUrls,
  findRemovedUncertainRefs,
  formalizeLocally,
  inferReferences,
  modeReviewSection,
  validateMarkdown
} = require('../../../scripts/editorial/markdown')

describe('editorial/markdown', () => {
  test('extracts informal ref markers with context', () => {
    const refs = extractRefMarkers(
      'This argues from ref1 and later ref2. ref1 matters.'
    )
    expect(refs.map(ref => ref.marker)).toEqual(['ref1', 'ref2'])
    expect(refs[0].occurrences).toBe(2)
    expect(refs[0].contexts[0]).toContain('ref1')
  })

  test('infers explicit nearby file paths as high confidence', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'editorial-ref-'))
    fs.mkdirSync(path.join(root, 'docs'))
    fs.writeFileSync(path.join(root, 'docs', 'kernel.md'), '# kernel')

    const refs = inferReferences(
      'See ref1 in `docs/kernel.md` for the invariant.',
      root
    )
    expect(refs.markers[0].selected).toEqual(
      expect.objectContaining({
        type: 'file',
        target: 'docs/kernel.md',
        confidence: 'high'
      })
    )
  })

  test('flags malformed code fences', () => {
    const validation = validateMarkdown('before\n```js\nconst x = 1\n')
    expect(validation.ok).toBe(false)
    expect(validation.issues[0].code).toBe('malformed_code_fence')
  })

  test('flags unsupported unknown markdown blocks', () => {
    const validation = validateMarkdown(
      'hello\n<unknown url="x" alt="bookmark"/>'
    )
    expect(validation.ok).toBe(false)
    expect(validation.issues.map(issue => issue.code)).toContain(
      'unsupported_markdown_block'
    )
  })

  test('detects missing protected code blocks and urls', () => {
    const source = '```rust\nfn main() {}\n```\nhttps://example.com'
    const edited = 'No protected regions here.'
    const missing = findMissingProtectedRegions(source, edited)
    expect(missing.map(item => item.type)).toEqual(['code fence', 'url'])
  })

  test('passes when protected regions are preserved', () => {
    const source = 'A\n```c\nint main() {}\n```\nB'
    const edited = 'Intro\nA\n```c\nint main() {}\n```\nB'
    const validation = validateMarkdown(edited, { sourceMarkdown: source })
    expect(validation.ok).toBe(true)
  })

  test('allows supported Notion containers and ignores tags in code fences', () => {
    const markdown = [
      '<details>',
      '<summary>Sources</summary>',
      '<table>',
      '<tr><td>value</td></tr>',
      '</table>',
      '<mention-user url="https://www.notion.so/user">Ada</mention-user>',
      '</details>',
      '',
      '```html',
      '<unknown url="example"/>',
      '```'
    ].join('\n')
    expect(validateMarkdown(markdown).ok).toBe(true)
  })

  test('blocks malformed supported Notion containers', () => {
    const validation = validateMarkdown(
      '<mention-page url="https://www.notion.so/page">Page'
    )

    expect(validation.ok).toBe(false)
    expect(validation.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'malformed_notion_tag' })
      ])
    )
  })

  test('blocks removing uncertain refs and inventing external urls', () => {
    const source = 'This depends on ref1.'
    const edited = 'This depends on [a paper](https://invented.example/paper).'
    const refs = {
      markers: [
        {
          marker: 'ref1',
          confidence: 'unresolved',
          candidates: []
        }
      ]
    }

    expect(findRemovedUncertainRefs(source, edited, refs)).toHaveLength(1)
    expect(findNewExternalUrls(source, edited, refs)).toEqual([
      'https://invented.example/paper'
    ])
    expect(
      validateMarkdown(edited, { sourceMarkdown: source, refs }).issues.map(
        item => item.code
      )
    ).toEqual(
      expect.arrayContaining(['uncertain_ref_removed', 'new_external_url'])
    )
  })

  test('allows new internal links during editorial review', () => {
    const validation = validateMarkdown(
      '[Related note](/article/related) and [home](https://www.leoqin.com/)',
      { sourceMarkdown: 'No links yet.', refs: { markers: [] } }
    )
    expect(validation.ok).toBe(true)
  })

  test('uses AI safety note structure in local formalization and review', () => {
    const formalized = formalizeLocally('rough claim', {
      manifest: { source: { title: 'Agent Evals' } },
      mode: 'ai-safety-note'
    })
    expect(formalized).toContain('## Epistemic Status')

    const checklist = modeReviewSection('ai-safety-note').join('\n')
    expect(checklist).toContain('threat model')
    expect(checklist).toContain('falsifiers')

    const review = buildReview({
      draft: 'rough claim',
      formalized,
      refs: { markers: [] },
      mode: 'ai-safety-note',
      contentType: 'Research',
      metadata: {
        audience: 'AI safety researchers',
        summary: 'A source-grounded note about agent evals.',
        category: 'AI Safety',
        tags: ['evals', 'agents']
      },
      provider: 'local',
      validation: { ok: true, issues: [] }
    })
    expect(review).toContain('## AI Safety Review Checklist')
    expect(review).toContain('## Publication Readiness')
    expect(review).toContain('- Content type: Research')
    expect(review).toContain('[warn]')
  })
})
