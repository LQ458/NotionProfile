import CONTENT_CONFIG from '@/conf/content.config'

export const CONTENT_TYPES = CONTENT_CONFIG.CONTENT_TYPES

const PROPERTY_ALIASES = Object.freeze({
  contentType: ['contentType', 'ContentType', 'content_type', 'Content Type'],
  series: ['series', 'Series'],
  featured: ['featured', 'Featured'],
  evergreen: ['evergreen', 'Evergreen'],
  lastVerified: [
    'lastVerified',
    'LastVerified',
    'last_verified',
    'Last Verified'
  ],
  techVersions: [
    'techVersions',
    'TechVersions',
    'tech_versions',
    'Tech Versions'
  ],
  notificationPolicy: [
    'notificationPolicy',
    'NotificationPolicy',
    'notification_policy',
    'Notification Policy'
  ],
  updateType: ['updateType', 'UpdateType', 'update_type', 'Update Type'],
  notificationVersion: [
    'notificationVersion',
    'NotificationVersion',
    'notification_version',
    'Notification Version'
  ],
  notifyAt: ['notifyAt', 'NotifyAt', 'notify_at', 'Notify At'],
  relatedProjects: [
    'relatedProjects',
    'RelatedProjects',
    'related_projects',
    'Related Projects'
  ],
  noIndex: ['noIndex', 'NoIndex', 'no_index', 'No Index'],
  redirectFrom: [
    'redirectFrom',
    'RedirectFrom',
    'redirect_from',
    'Redirect From'
  ]
})

/**
 * Adds the optional content model without changing legacy routing metadata.
 */
export function normalizeContentMetadata(page = {}) {
  const source =
    page && typeof page === 'object' && !Array.isArray(page) ? page : {}
  const contentType = normalizeContentType(
    readProperty(source, PROPERTY_ALIASES.contentType).value,
    source.type
  )
  const featuredEntry = readProperty(source, PROPERTY_ALIASES.featured)
  const explicitFeatured = normalizeCheckbox(featuredEntry.value)

  return {
    ...source,
    contentType,
    series: normalizeText(readProperty(source, PROPERTY_ALIASES.series).value),
    featured: explicitFeatured === true || hasFeaturedTag(source.tags),
    evergreen:
      normalizeCheckbox(
        readProperty(source, PROPERTY_ALIASES.evergreen).value
      ) ?? false,
    lastVerified: normalizeDate(
      readProperty(source, PROPERTY_ALIASES.lastVerified).value
    ),
    techVersions: normalizeList(
      readProperty(source, PROPERTY_ALIASES.techVersions).value
    ),
    notificationPolicy:
      normalizeText(
        readProperty(source, PROPERTY_ALIASES.notificationPolicy).value
      ) || CONTENT_CONFIG.CONTENT_DEFAULTS.notificationPolicy,
    updateType:
      normalizeText(readProperty(source, PROPERTY_ALIASES.updateType).value) ||
      CONTENT_CONFIG.CONTENT_DEFAULTS.updateType,
    notificationVersion: normalizeVersion(
      readProperty(source, PROPERTY_ALIASES.notificationVersion).value,
      CONTENT_CONFIG.CONTENT_DEFAULTS.notificationVersion
    ),
    notifyAt: normalizeDate(
      readProperty(source, PROPERTY_ALIASES.notifyAt).value
    ),
    relatedProjects: normalizeList(
      readProperty(source, PROPERTY_ALIASES.relatedProjects).value
    ),
    noIndex:
      normalizeCheckbox(readProperty(source, PROPERTY_ALIASES.noIndex).value) ??
      false,
    redirectFrom: normalizeList(
      readProperty(source, PROPERTY_ALIASES.redirectFrom).value
    )
  }
}

function normalizeContentType(value, legacyType) {
  const raw = normalizeText(value)
  const normalizedKey = raw.toLowerCase()
  const alias = CONTENT_CONFIG.CONTENT_TYPE_ALIASES[normalizedKey]
  if (alias) return alias

  const knownType = CONTENT_TYPES.find(
    contentType => contentType.toLowerCase() === normalizedKey
  )
  if (knownType) return knownType

  if (!raw && normalizeText(legacyType).toLowerCase() === 'post') {
    return CONTENT_CONFIG.CONTENT_DEFAULTS.postContentType
  }

  return raw
}

function readProperty(source, names) {
  const roots = [source]
  if (
    source.properties &&
    typeof source.properties === 'object' &&
    !Array.isArray(source.properties)
  ) {
    roots.push(source.properties)
  }

  for (const root of roots) {
    for (const name of names) {
      if (
        Object.prototype.hasOwnProperty.call(root, name) &&
        root[name] !== undefined
      ) {
        return { found: true, value: root[name] }
      }
    }

    const compactNames = new Set(names.map(compactKey))
    for (const [name, value] of Object.entries(root)) {
      if (value !== undefined && compactNames.has(compactKey(name))) {
        return { found: true, value }
      }
    }
  }

  return { found: false, value: undefined }
}

function compactKey(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function normalizeText(value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'bigint') {
    return String(value)
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : value.toISOString()
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return ''
    if (isLegacyTextDecoration(value)) return normalizeText(value[0])
    if (value.every(isTextFragment)) {
      return value.map(textFromFragment).join('').trim()
    }

    for (const item of value) {
      const text = normalizeText(item)
      if (text) return text
    }
    return ''
  }

  if (typeof value === 'object') {
    if (value.select !== undefined) return normalizeText(value.select)
    if (value.status !== undefined) return normalizeText(value.status)
    if (value.rich_text !== undefined) return joinTextFragments(value.rich_text)
    if (value.title !== undefined) return joinTextFragments(value.title)
    if (value.plain_text !== undefined) return normalizeText(value.plain_text)
    if (value.text !== undefined) return normalizeText(value.text)
    if (value.content !== undefined) return normalizeText(value.content)
    if (value.name !== undefined) return normalizeText(value.name)
    if (value.formula !== undefined) return normalizeText(value.formula)
    if (value.value !== undefined) return normalizeText(value.value)
  }

  return ''
}

function normalizeList(value) {
  const items = []
  collectListItems(value, items)
  return [...new Set(items)]
}

function collectListItems(value, items) {
  if (value === null || value === undefined || value === '') return

  if (Array.isArray(value)) {
    if (value.every(isTextFragment)) {
      addListText(joinTextFragments(value), items)
      return
    }
    value.forEach(item => collectListItems(item, items))
    return
  }

  if (typeof value === 'object') {
    if (value.multi_select !== undefined) {
      collectListItems(value.multi_select, items)
      return
    }
    if (value.relation !== undefined) {
      collectListItems(value.relation, items)
      return
    }
    if (value.rich_text !== undefined) {
      addListText(joinTextFragments(value.rich_text), items)
      return
    }
    if (value.title !== undefined) {
      addListText(joinTextFragments(value.title), items)
      return
    }
    if (value.id !== undefined && Object.keys(value).length === 1) {
      addListText(value.id, items)
      return
    }
  }

  addListText(normalizeText(value), items)
}

function addListText(value, items) {
  String(value || '')
    .split(/[\n,;]+/)
    .map(item => item.trim())
    .filter(Boolean)
    .forEach(item => items.push(item))
}

function normalizeCheckbox(value) {
  if (value === null || value === undefined || value === '') return undefined
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0

  if (Array.isArray(value)) {
    for (const item of value) {
      const checked = normalizeCheckbox(item)
      if (checked !== undefined) return checked
    }
    return undefined
  }

  if (typeof value === 'object') {
    if (value.checkbox !== undefined) return normalizeCheckbox(value.checkbox)
    if (value.boolean !== undefined) return normalizeCheckbox(value.boolean)
    if (value.formula !== undefined) return normalizeCheckbox(value.formula)
    if (value.value !== undefined) return normalizeCheckbox(value.value)
  }

  const normalized = normalizeText(value).toLowerCase()
  if (['true', 'yes', 'y', '1', 'on', 'checked', '是'].includes(normalized)) {
    return true
  }
  if (
    ['false', 'no', 'n', '0', 'off', 'unchecked', '否'].includes(normalized)
  ) {
    return false
  }
  return undefined
}

function normalizeVersion(value, fallback) {
  const text = normalizeText(value)
  if (!text) return fallback
  const number = Number(text)
  return Number.isFinite(number) ? number : text
}

function normalizeDate(value) {
  if (value === null || value === undefined || value === '') return null
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString()
  }
  if (typeof value === 'number') {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? null : date.toISOString()
  }
  if (typeof value === 'string') return value.trim() || null

  if (Array.isArray(value)) {
    for (const item of value) {
      const date = normalizeDate(item)
      if (date) return date
    }
    return null
  }

  if (typeof value === 'object') {
    if (value.date !== undefined) return normalizeDate(value.date)
    if (value.start !== undefined) return normalizeDate(value.start)
    if (value.start_date !== undefined) {
      const startDate = normalizeText(value.start_date)
      const startTime = normalizeText(value.start_time)
      if (!startDate) return null
      return startTime ? `${startDate}T${startTime}` : startDate
    }
    if (value.value !== undefined) return normalizeDate(value.value)
  }

  return null
}

function hasFeaturedTag(tags) {
  const featuredTags = new Set(
    CONTENT_CONFIG.FEATURED_TAGS.map(tag => tag.toLowerCase())
  )
  return normalizeList(tags).some(tag => featuredTags.has(tag.toLowerCase()))
}

function isLegacyTextDecoration(value) {
  return (
    Array.isArray(value) &&
    typeof value[0] === 'string' &&
    (value.length === 1 || Array.isArray(value[1]))
  )
}

function isTextFragment(value) {
  return (
    isLegacyTextDecoration(value) ||
    (value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      (value.plain_text !== undefined || value.text !== undefined))
  )
}

function textFromFragment(value) {
  if (isLegacyTextDecoration(value)) return String(value[0] ?? '')
  if (value?.plain_text !== undefined) return String(value.plain_text ?? '')
  if (value?.text?.content !== undefined)
    return String(value.text.content ?? '')
  return normalizeText(value)
}

function joinTextFragments(value) {
  if (!Array.isArray(value)) return normalizeText(value)
  return value.map(textFromFragment).join('').trim()
}

export default normalizeContentMetadata
