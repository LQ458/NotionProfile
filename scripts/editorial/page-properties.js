function plainTextProperty(prop) {
  if (!prop) return ''
  if (prop.type === 'title')
    return (prop.title || []).map(item => item.plain_text || '').join('')
  if (prop.type === 'rich_text')
    return (prop.rich_text || []).map(item => item.plain_text || '').join('')
  return ''
}

function richText(content) {
  return { rich_text: textObjects(content) }
}

function titleText(content) {
  return {
    title: textObjects(content || 'Untitled')
  }
}

function textObjects(content) {
  const text = String(content || '')
  if (!text) return []
  const chunks = text.match(/[\s\S]{1,2000}/g) || []
  if (chunks.length > 100) {
    throw new Error('Rich text exceeds the supported Notion property limit')
  }
  return chunks.map(chunk => ({ type: 'text', text: { content: chunk } }))
}

function findPropertyByName(properties, names) {
  const lowered = names.map(name => name.toLowerCase())
  return Object.entries(properties || {}).find(([name]) =>
    lowered.includes(name.toLowerCase())
  )
}

function buildSiblingPageProperties(sourcePage, opts = {}) {
  const sourceProperties = sourcePage.properties || {}
  const titleEntry =
    Object.entries(sourceProperties).find(
      ([, prop]) => prop.type === 'title'
    ) || findPropertyByName(sourceProperties, ['title', 'Name'])
  const titleName = titleEntry?.[0] || 'title'
  const sourceTitle = plainTextProperty(titleEntry?.[1]) || 'Untitled'
  const targetTitle = opts.title || `Formalized: ${sourceTitle}`
  const props = {
    [titleName]: titleText(targetTitle)
  }

  setSelectLike(props, sourceProperties, ['status', 'Status'], 'Draft')
  copyOrSetSelect(props, sourceProperties, ['type', 'Type'], null, 'Post')
  copySelectLike(props, sourceProperties, ['category', 'Category'])
  copyMultiSelect(props, sourceProperties, ['tags', 'Tags'])
  copyRichText(props, sourceProperties, ['summary', 'Summary'])
  copyDate(props, sourceProperties, ['date', 'Date'])
  copyOrSetSelect(
    props,
    sourceProperties,
    ['ContentType', 'content_type', 'Content Type'],
    opts.contentType
  )
  copyRichText(props, sourceProperties, ['Series', 'series'])
  copyDate(props, sourceProperties, [
    'LastVerified',
    'last_verified',
    'Last Verified'
  ])
  copyTextOrMultiSelect(props, sourceProperties, [
    'TechVersions',
    'tech_versions',
    'Tech Versions'
  ])
  copyCheckbox(props, sourceProperties, ['Featured', 'featured'])
  copyCheckbox(props, sourceProperties, ['Evergreen', 'evergreen'])
  copySelect(props, sourceProperties, [
    'NotificationPolicy',
    'notification_policy',
    'Notification Policy'
  ])
  copySelect(props, sourceProperties, [
    'UpdateType',
    'update_type',
    'Update Type'
  ])
  copyNumber(props, sourceProperties, [
    'NotificationVersion',
    'notification_version',
    'Notification Version'
  ])
  copyDate(props, sourceProperties, ['NotifyAt', 'notify_at', 'Notify At'])
  copyTextOrRelation(props, sourceProperties, [
    'RelatedProjects',
    'related_projects',
    'Related Projects'
  ])
  copyCheckbox(props, sourceProperties, ['NoIndex', 'no_index', 'No Index'])
  copyRichText(props, sourceProperties, [
    'RedirectFrom',
    'redirect_from',
    'Redirect From'
  ])
  setSlug(props, sourceProperties, ['slug', 'Slug'], targetTitle)
  setExt(props, sourceProperties, opts)

  return props
}

function setSelectLike(props, sourceProperties, names, value) {
  const entry = findPropertyByName(sourceProperties, names)
  if (!entry) return
  const [name, prop] = entry
  if (prop.type === 'select') props[name] = { select: { name: value } }
  if (prop.type === 'status') props[name] = { status: { name: value } }
}

function copySelectLike(props, sourceProperties, names) {
  const entry = findPropertyByName(sourceProperties, names)
  if (!entry) return
  const [name, prop] = entry
  if (prop.type === 'select' && prop.select?.name) {
    props[name] = { select: { name: prop.select.name } }
  }
  if (prop.type === 'status' && prop.status?.name) {
    props[name] = { status: { name: prop.status.name } }
  }
}

function copySelect(props, sourceProperties, names) {
  const entry = findPropertyByName(sourceProperties, names)
  if (!entry) return
  const [name, prop] = entry
  assertPropertyType(name, prop, 'select')
  if (prop.select?.name) props[name] = { select: { name: prop.select.name } }
}

function copyMultiSelect(props, sourceProperties, names) {
  const entry = findPropertyByName(sourceProperties, names)
  if (!entry) return
  const [name, prop] = entry
  if (prop.type === 'multi_select') {
    props[name] = {
      multi_select: (prop.multi_select || []).map(item => ({ name: item.name }))
    }
  }
}

function copyOrSetSelect(props, sourceProperties, names, value, fallback) {
  const entry = findPropertyByName(sourceProperties, names)
  if (!entry) return
  const [name, prop] = entry
  assertPropertyType(name, prop, 'select')
  const selected = value || prop.select?.name || fallback
  if (selected) props[name] = { select: { name: selected } }
}

function copyRichText(props, sourceProperties, names) {
  const entry = findPropertyByName(sourceProperties, names)
  if (!entry) return
  const [name, prop] = entry
  assertPropertyType(name, prop, 'rich_text')
  const value = plainTextProperty(prop)
  if (value) props[name] = richText(value)
}

function copyTextOrMultiSelect(props, sourceProperties, names) {
  const entry = findPropertyByName(sourceProperties, names)
  if (!entry) return
  const [name, prop] = entry
  if (prop.type === 'rich_text') {
    const value = plainTextProperty(prop)
    if (value) props[name] = richText(value)
    return
  }
  if (prop.type === 'multi_select') {
    props[name] = {
      multi_select: (prop.multi_select || []).map(item => ({ name: item.name }))
    }
    return
  }
  throwUnsupportedPropertyType(name, prop, ['rich_text', 'multi_select'])
}

function copyTextOrRelation(props, sourceProperties, names) {
  const entry = findPropertyByName(sourceProperties, names)
  if (!entry) return
  const [name, prop] = entry
  if (prop.type === 'rich_text') {
    const value = plainTextProperty(prop)
    if (value) props[name] = richText(value)
    return
  }
  if (prop.type === 'relation') {
    props[name] = {
      relation: (prop.relation || []).map(item => ({ id: item.id }))
    }
    return
  }
  throwUnsupportedPropertyType(name, prop, ['rich_text', 'relation'])
}

function copyDate(props, sourceProperties, names) {
  const entry = findPropertyByName(sourceProperties, names)
  if (!entry) return
  const [name, prop] = entry
  assertPropertyType(name, prop, 'date')
  if (prop.date?.start) {
    props[name] = {
      date: { start: prop.date.start, end: prop.date.end || null }
    }
  }
}

function copyCheckbox(props, sourceProperties, names) {
  const entry = findPropertyByName(sourceProperties, names)
  if (!entry) return
  const [name, prop] = entry
  assertPropertyType(name, prop, 'checkbox')
  props[name] = { checkbox: Boolean(prop.checkbox) }
}

function copyNumber(props, sourceProperties, names) {
  const entry = findPropertyByName(sourceProperties, names)
  if (!entry) return
  const [name, prop] = entry
  assertPropertyType(name, prop, 'number')
  if (prop.number !== null && prop.number !== undefined) {
    props[name] = { number: prop.number }
  }
}

function assertPropertyType(name, prop, expected) {
  if (prop.type !== expected) {
    throw new Error(
      `Notion property ${name} must be ${expected}, received ${prop.type || 'unknown'}`
    )
  }
}

function throwUnsupportedPropertyType(name, prop, expected) {
  throw new Error(
    `Notion property ${name} must be ${expected.join(' or ')}, received ${prop.type || 'unknown'}`
  )
}

function setSlug(props, sourceProperties, names, title) {
  const entry = findPropertyByName(sourceProperties, names)
  if (!entry) return
  const [name, prop] = entry
  if (prop.type !== 'rich_text') return
  const current = plainTextProperty(prop)
  const base = current || slugify(title)
  props[name] = richText(`${base.replace(/-formalized$/i, '')}-formalized`)
}

function setExt(props, sourceProperties, opts) {
  const entry = findPropertyByName(sourceProperties, ['ext', 'Ext'])
  if (!entry) return
  const [name, prop] = entry
  if (prop.type !== 'rich_text') return

  let ext = {}
  const current = plainTextProperty(prop)
  if (current) {
    try {
      ext = JSON.parse(current)
    } catch {
      props[name] = richText(current)
      return
    }
  }

  ext.editorial = {
    ...(ext.editorial || {}),
    source_page_id: opts.sourcePageId,
    source_run_id: opts.runId,
    mode: opts.mode,
    formalized_at: new Date().toISOString(),
    ref_confidence: summarizeRefConfidence(opts.refs)
  }

  props[name] = richText(JSON.stringify(ext))
}

function summarizeRefConfidence(refs) {
  const markers = refs?.markers || []
  if (!markers.length) return 'none'
  if (markers.some(item => ['low', 'unresolved'].includes(item.confidence)))
    return 'mixed'
  if (markers.some(item => item.confidence === 'medium')) return 'medium'
  return 'high'
}

function slugify(value) {
  return (
    String(value || 'formalized-post')
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'formalized-post'
  )
}

function normalizeParent(parent) {
  if (!parent)
    throw new Error('Source page has no parent; cannot create sibling page')
  if (parent.type === 'data_source_id' && parent.data_source_id) {
    return { type: 'data_source_id', data_source_id: parent.data_source_id }
  }
  if (parent.data_source_id) {
    return { type: 'data_source_id', data_source_id: parent.data_source_id }
  }
  if (parent.type === 'database_id' && parent.database_id) {
    return { type: 'database_id', database_id: parent.database_id }
  }
  if (parent.database_id) {
    return { database_id: parent.database_id }
  }
  if (parent.type === 'page_id' && parent.page_id) {
    return { type: 'page_id', page_id: parent.page_id }
  }
  if (parent.page_id) {
    return { type: 'page_id', page_id: parent.page_id }
  }
  throw new Error(`Unsupported source page parent: ${JSON.stringify(parent)}`)
}

module.exports = {
  buildSiblingPageProperties,
  normalizeParent,
  plainTextProperty,
  richText,
  titleText
}
