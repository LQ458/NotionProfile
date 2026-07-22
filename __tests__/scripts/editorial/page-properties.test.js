const {
  buildSiblingPageProperties,
  normalizeParent
} = require('../../../scripts/editorial/page-properties')

const rich = text => ({
  id: 'x',
  type: 'rich_text',
  rich_text: text ? [{ plain_text: text }] : []
})

describe('editorial/page-properties', () => {
  test('builds safe sibling properties and avoids slug collision', () => {
    const page = {
      id: 'page-1',
      properties: {
        title: {
          type: 'title',
          title: [{ plain_text: 'Rough Draft' }]
        },
        status: { type: 'select', select: { name: 'Draft' } },
        type: { type: 'select', select: { name: 'Post' } },
        category: { type: 'select', select: { name: 'Systems' } },
        tags: { type: 'multi_select', multi_select: [{ name: 'kernel' }] },
        summary: rich('A concise kernel note.'),
        ContentType: { type: 'select', select: null },
        Series: rich('Kernel internals'),
        LastVerified: {
          type: 'date',
          date: { start: '2026-07-22', end: null }
        },
        TechVersions: rich('Linux 6.8'),
        Featured: { type: 'checkbox', checkbox: true },
        Evergreen: { type: 'checkbox', checkbox: true },
        NotificationPolicy: {
          type: 'select',
          select: { name: 'Digest' }
        },
        UpdateType: { type: 'select', select: { name: 'Major' } },
        NotificationVersion: { type: 'number', number: 2 },
        NotifyAt: {
          type: 'date',
          date: { start: '2026-07-23', end: null }
        },
        RelatedProjects: rich('project-one, project-two'),
        NoIndex: { type: 'checkbox', checkbox: false },
        RedirectFrom: rich('/old-kernel-note'),
        slug: rich('rough-draft'),
        ext: rich('{"foo":true}')
      }
    }

    const props = buildSiblingPageProperties(page, {
      sourcePageId: 'source-id',
      runId: 'run-id',
      mode: 'kernel-notes',
      contentType: 'Note',
      refs: { markers: [{ confidence: 'low' }] }
    })

    expect(props.title.title[0].text.content).toBe('Formalized: Rough Draft')
    expect(props.status.select.name).toBe('Draft')
    expect(props.type.select.name).toBe('Post')
    expect(props.category.select.name).toBe('Systems')
    expect(props.tags.multi_select).toEqual([{ name: 'kernel' }])
    expect(props.summary.rich_text[0].text.content).toBe(
      'A concise kernel note.'
    )
    expect(props.ContentType.select.name).toBe('Note')
    expect(props.Series.rich_text[0].text.content).toBe('Kernel internals')
    expect(props.LastVerified.date.start).toBe('2026-07-22')
    expect(props.TechVersions.rich_text[0].text.content).toBe('Linux 6.8')
    expect(props.Featured.checkbox).toBe(true)
    expect(props.Evergreen.checkbox).toBe(true)
    expect(props.NotificationPolicy.select.name).toBe('Digest')
    expect(props.UpdateType.select.name).toBe('Major')
    expect(props.NotificationVersion.number).toBe(2)
    expect(props.NotifyAt.date.start).toBe('2026-07-23')
    expect(props.RelatedProjects.rich_text[0].text.content).toBe(
      'project-one, project-two'
    )
    expect(props.NoIndex.checkbox).toBe(false)
    expect(props.RedirectFrom.rich_text[0].text.content).toBe(
      '/old-kernel-note'
    )
    expect(props.slug.rich_text[0].text.content).toBe('rough-draft-formalized')
    expect(JSON.parse(props.ext.rich_text[0].text.content).editorial).toEqual(
      expect.objectContaining({
        source_page_id: 'source-id',
        source_run_id: 'run-id',
        mode: 'kernel-notes',
        ref_confidence: 'mixed'
      })
    )
  })

  test('normalizes new data source parent shape', () => {
    expect(
      normalizeParent({ type: 'data_source_id', data_source_id: 'abc' })
    ).toEqual({ type: 'data_source_id', data_source_id: 'abc' })
  })

  test('keeps working when an older database has no optional metadata fields', () => {
    const props = buildSiblingPageProperties(
      {
        properties: {
          title: {
            type: 'title',
            title: [{ plain_text: 'Legacy Draft' }]
          },
          status: { type: 'select', select: { name: 'Draft' } },
          type: { type: 'select', select: { name: 'Post' } },
          slug: rich('legacy-draft')
        }
      },
      { contentType: 'Guide' }
    )

    expect(props.title.title[0].text.content).toBe('Formalized: Legacy Draft')
    expect(props).not.toHaveProperty('ContentType')
    expect(props).not.toHaveProperty('Series')
    expect(props).not.toHaveProperty('LastVerified')
    expect(props).not.toHaveProperty('TechVersions')
    expect(props).not.toHaveProperty('Featured')
    expect(props).not.toHaveProperty('Evergreen')
    expect(props).not.toHaveProperty('NotificationPolicy')
    expect(props).not.toHaveProperty('NoIndex')
  })

  test('copies structured version and project metadata when the schema uses it', () => {
    const props = buildSiblingPageProperties({
      properties: {
        title: { type: 'title', title: [{ plain_text: 'Structured Draft' }] },
        TechVersions: {
          type: 'multi_select',
          multi_select: [{ name: 'Next.js 14' }, { name: 'Node 22' }]
        },
        RelatedProjects: {
          type: 'relation',
          relation: [{ id: 'project-a' }, { id: 'project-b' }]
        }
      }
    })

    expect(props.TechVersions.multi_select).toEqual([
      { name: 'Next.js 14' },
      { name: 'Node 22' }
    ])
    expect(props.RelatedProjects.relation).toEqual([
      { id: 'project-a' },
      { id: 'project-b' }
    ])
  })

  test('preserves Page type instead of silently converting it to Post', () => {
    const props = buildSiblingPageProperties({
      properties: {
        title: { type: 'title', title: [{ plain_text: 'About Draft' }] },
        status: { type: 'select', select: { name: 'Draft' } },
        type: { type: 'select', select: { name: 'Page' } }
      }
    })

    expect(props.type.select.name).toBe('Page')
  })

  test('preserves long ext json instead of truncating it', () => {
    const longValue = 'x'.repeat(5000)
    const props = buildSiblingPageProperties(
      {
        properties: {
          title: {
            type: 'title',
            title: [{ plain_text: 'Long Metadata' }]
          },
          ext: rich(JSON.stringify({ longValue }))
        }
      },
      {
        sourcePageId: 'source-id',
        runId: 'run-id',
        mode: 'technical-blog'
      }
    )
    const copied = props.ext.rich_text.map(item => item.text.content).join('')

    expect(copied.length).toBeGreaterThan(5000)
    expect(JSON.parse(copied).longValue).toBe(longValue)
    expect(JSON.parse(copied).editorial.source_page_id).toBe('source-id')
  })

  test('rejects optional metadata fields with incompatible Notion types', () => {
    expect(() =>
      buildSiblingPageProperties(
        {
          properties: {
            title: {
              type: 'title',
              title: [{ plain_text: 'Wrong Schema' }]
            },
            ContentType: rich('Guide')
          }
        },
        { contentType: 'Guide' }
      )
    ).toThrow('ContentType must be select')
  })

  test('keeps legacy database parent shape as fallback', () => {
    expect(normalizeParent({ type: 'database_id', database_id: 'db' })).toEqual(
      {
        type: 'database_id',
        database_id: 'db'
      }
    )
  })
})
