const {
  CONTENT_TYPES,
  WRITING_STANDARD_VERSION,
  buildPublicationReadiness,
  contentTypeInstructions,
  extractEditorialMetadata,
  normalizeContentType,
  resolveContentType
} = require('../../../scripts/editorial/content-standard')

const rich = value => ({
  type: 'rich_text',
  rich_text: value ? [{ plain_text: value }] : []
})

describe('editorial/content-standard', () => {
  test('normalizes aliases and resolves mode defaults', () => {
    expect(WRITING_STANDARD_VERSION).toBe(1)
    expect(CONTENT_TYPES).toContain('Research')
    expect(normalizeContentType('til')).toBe('Note')
    expect(resolveContentType({ mode: 'lesswrong' })).toBe('Opinion')
    expect(resolveContentType({ requested: 'guide', source: 'Article' })).toBe(
      'Guide'
    )
    expect(() => resolveContentType({ requested: 'Essay' })).toThrow(
      'Invalid content type'
    )
  })

  test('extracts optional metadata from a Notion page', () => {
    const page = {
      properties: {
        title: { type: 'title', title: [{ plain_text: 'A Guide' }] },
        summary: rich('How to verify a deployment.'),
        category: { type: 'select', select: { name: 'Infrastructure' } },
        tags: {
          type: 'multi_select',
          multi_select: [{ name: 'Vercel' }, { name: 'Next.js' }]
        },
        ContentType: { type: 'select', select: { name: 'Guide' } },
        Series: rich('Deployments'),
        LastVerified: {
          type: 'date',
          date: { start: '2026-07-22', end: null }
        },
        TechVersions: rich('Next.js 15.2'),
        Featured: { type: 'checkbox', checkbox: true },
        Evergreen: { type: 'checkbox', checkbox: false },
        NotificationPolicy: {
          type: 'select',
          select: { name: 'Digest' }
        },
        UpdateType: { type: 'select', select: { name: 'Major' } },
        NotificationVersion: { type: 'number', number: 2 },
        NotifyAt: { type: 'date', date: { start: '2026-07-23' } },
        RelatedProjects: rich('project-one'),
        NoIndex: { type: 'checkbox', checkbox: false },
        RedirectFrom: rich('/old-guide')
      }
    }

    expect(extractEditorialMetadata(page)).toEqual({
      title: 'A Guide',
      summary: 'How to verify a deployment.',
      category: 'Infrastructure',
      tags: ['Vercel', 'Next.js'],
      content_type: 'Guide',
      series: 'Deployments',
      last_verified: '2026-07-22',
      tech_versions: 'Next.js 15.2',
      featured: true,
      evergreen: false,
      notification_policy: 'Digest',
      update_type: 'Major',
      notification_version: 2,
      notify_at: '2026-07-23',
      related_projects: 'project-one',
      no_index: false,
      redirect_from: '/old-guide'
    })
  })

  test('produces warnings without turning them into blockers', () => {
    const checks = buildPublicationReadiness({
      draft: 'A rough thought.',
      formalized: 'A short note.',
      contentType: 'Guide',
      metadata: {}
    })

    expect(checks.every(item => ['ok', 'warn'].includes(item.status))).toBe(
      true
    )
    expect(checks.find(item => item.id === 'tech_versions').status).toBe('warn')
    expect(checks.find(item => item.id === 'summary').status).toBe('warn')
  })

  test('recognizes a publication-ready guide and its type brief', () => {
    const text = [
      'Audience: developers familiar with Next.js.',
      'Thesis: use explicit cache validation because it makes failures visible.',
      'Evidence comes from a tested benchmark on Next.js 15.2.',
      'The limitation is that this does not apply to static exports.',
      '[ISR details](/article/isr-cache)',
      '[Deployment notes](https://www.leoqin.com/article/deployments)'
    ].join('\n\n')
    const checks = buildPublicationReadiness({
      draft: text,
      formalized: text,
      contentType: 'Guide',
      metadata: {
        audience: 'Next.js developers',
        summary: 'A guide to explicit cache validation.',
        category: 'Infrastructure',
        tags: ['Next.js', 'Vercel'],
        last_verified: '2026-07-22',
        tech_versions: 'Next.js 15.2'
      }
    })

    expect(checks.every(item => item.status === 'ok')).toBe(true)
    expect(contentTypeInstructions('Guide')).toContain('reproducible')
  })
})
