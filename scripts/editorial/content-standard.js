const CONTENT_TYPES = Object.freeze([
  'Article',
  'Guide',
  'Note',
  'Postmortem',
  'Research',
  'Project',
  'Changelog',
  'Opinion'
])

const WRITING_STANDARD_VERSION = 1

const MODE_DEFAULT_CONTENT_TYPE = Object.freeze({
  'technical-blog': 'Article',
  lesswrong: 'Opinion',
  'kernel-notes': 'Note',
  'ai-safety-note': 'Research'
})

const CONTENT_TYPE_BRIEFS = Object.freeze({
  Article: [
    'Make the question or problem legible, then support one answer or position with concrete evidence and boundaries.'
  ],
  Guide: [
    'Identify the audience and prerequisites, preserve versioned environment details, and include reproducible steps, verification, and known limits.'
  ],
  Note: [
    'Keep one useful learning in context. Preserve the command, example, source, or next question without padding it into an essay.'
  ],
  Postmortem: [
    'Preserve the environment and timeline, impact, root cause versus contributing factors, fix, and prevention.'
  ],
  Research: [
    'State the question, method or data, result, uncertainty, and enough detail for a reader to inspect or reproduce the work.'
  ],
  Project: [
    'Explain the problem, current status, architecture or approach, evidence of use, and links to code, demo, or documentation.'
  ],
  Changelog: [
    'Keep the version or date, what changed, user impact or migration notes, and known issues.'
  ],
  Opinion: [
    'Preserve the thesis, evidence, assumptions, serious objections, remaining uncertainty, and what could change the view.'
  ]
})

function normalizeContentType(value) {
  const raw = String(value || '').trim()
  if (!raw) return null
  if (raw.toLowerCase() === 'til') return 'Note'
  return (
    CONTENT_TYPES.find(item => item.toLowerCase() === raw.toLowerCase()) || null
  )
}

function resolveContentType({ requested, source, mode } = {}) {
  if (requested) {
    const normalized = normalizeContentType(requested)
    if (!normalized) {
      throw new Error(
        `Invalid content type: ${requested}. Options: ${CONTENT_TYPES.join(', ')}`
      )
    }
    return normalized
  }

  return (
    normalizeContentType(source) ||
    MODE_DEFAULT_CONTENT_TYPE[mode] ||
    MODE_DEFAULT_CONTENT_TYPE['technical-blog']
  )
}

function contentTypeInstructions(contentType) {
  return (
    CONTENT_TYPE_BRIEFS[normalizeContentType(contentType)] ||
    CONTENT_TYPE_BRIEFS.Article
  ).join(' ')
}

function extractEditorialMetadata(page = {}) {
  const properties = page.properties || {}
  return {
    title: propertyValue(properties, ['title', 'Name']),
    summary: propertyValue(properties, ['summary', 'Summary']),
    category: propertyValue(properties, ['category', 'Category']),
    tags: propertyValues(properties, ['tags', 'Tags']),
    content_type: normalizeContentType(
      propertyValue(properties, ['ContentType', 'content_type', 'Content Type'])
    ),
    series: propertyValue(properties, ['Series', 'series']),
    last_verified: propertyValue(properties, [
      'LastVerified',
      'last_verified',
      'Last Verified'
    ]),
    tech_versions: propertyValue(properties, [
      'TechVersions',
      'tech_versions',
      'Tech Versions'
    ]),
    featured: propertyValue(properties, ['Featured', 'featured']),
    evergreen: propertyValue(properties, ['Evergreen', 'evergreen']),
    notification_policy: propertyValue(properties, [
      'NotificationPolicy',
      'notification_policy',
      'Notification Policy'
    ]),
    update_type: propertyValue(properties, [
      'UpdateType',
      'update_type',
      'Update Type'
    ]),
    notification_version: propertyValue(properties, [
      'NotificationVersion',
      'notification_version',
      'Notification Version'
    ]),
    notify_at: propertyValue(properties, [
      'NotifyAt',
      'notify_at',
      'Notify At'
    ]),
    related_projects: propertyValue(properties, [
      'RelatedProjects',
      'related_projects',
      'Related Projects'
    ]),
    no_index: propertyValue(properties, ['NoIndex', 'no_index', 'No Index']),
    redirect_from: propertyValue(properties, [
      'RedirectFrom',
      'redirect_from',
      'Redirect From'
    ])
  }
}

function propertyEntry(properties, names) {
  const wanted = names.map(name => name.toLowerCase())
  return Object.entries(properties || {}).find(([name]) =>
    wanted.includes(name.toLowerCase())
  )
}

function propertyValue(properties, names) {
  const prop = propertyEntry(properties, names)?.[1]
  if (!prop) return ''
  if (prop.type === 'title') return joinPlainText(prop.title)
  if (prop.type === 'rich_text') return joinPlainText(prop.rich_text)
  if (prop.type === 'select') return prop.select?.name || ''
  if (prop.type === 'status') return prop.status?.name || ''
  if (prop.type === 'date') return prop.date?.start || ''
  if (prop.type === 'checkbox') return Boolean(prop.checkbox)
  if (prop.type === 'number') return prop.number ?? ''
  if (prop.type === 'multi_select') {
    return (prop.multi_select || [])
      .map(item => item.name)
      .filter(Boolean)
      .join(', ')
  }
  return ''
}

function propertyValues(properties, names) {
  const prop = propertyEntry(properties, names)?.[1]
  if (prop?.type === 'multi_select') {
    return (prop.multi_select || []).map(item => item.name).filter(Boolean)
  }
  const value = propertyValue(properties, names)
  return value ? [value] : []
}

function joinPlainText(items = []) {
  return items.map(item => item.plain_text || item.text?.content || '').join('')
}

function buildPublicationReadiness({
  draft = '',
  formalized = '',
  refs = { markers: [] },
  contentType = 'Article',
  metadata = {}
} = {}) {
  const text = `${draft}\n${formalized}`
  const normalizedType = normalizeContentType(contentType) || 'Article'
  const resolvedRefs = (refs.markers || []).filter(
    item => item.selected && !['low', 'unresolved'].includes(item.confidence)
  )
  const internalLinks = extractInternalLinks(text)
  const versionExpected = [
    'Guide',
    'Postmortem',
    'Research',
    'Project'
  ].includes(normalizedType)

  return [
    check(
      'audience',
      Boolean(metadata.audience) || hasAudienceSignal(text),
      'Intended audience is explicit.',
      'State or confirm the intended audience and assumed background.'
    ),
    check(
      'core_claim',
      hasCoreClaimSignal(text),
      'A main claim, answer, or learning is visible.',
      'Confirm one main claim, answer, or learning; do not let structure replace the point.'
    ),
    check(
      'evidence',
      resolvedRefs.length > 0 || hasEvidenceSignal(text),
      'Concrete evidence, a source, code, data, or an example is present.',
      'Add or confirm concrete support: a source, code, data, experiment, incident, or example.'
    ),
    check(
      'tech_versions',
      !versionExpected ||
        Boolean(metadata.tech_versions) ||
        hasVersionSignal(text),
      versionExpected
        ? 'Relevant environment or version information is present.'
        : 'Version metadata is optional for this content type.',
      'Record relevant model, library, API, hardware, or environment versions.'
    ),
    check(
      'boundaries',
      hasBoundarySignal(text),
      'Boundaries, caveats, alternatives, or failure modes are visible.',
      'Confirm applicable boundaries, caveats, alternatives, or known failure modes.'
    ),
    check(
      'verification',
      Boolean(metadata.last_verified) || hasVerificationSignal(text),
      'A verification date or method is present.',
      'Add or confirm how the claim, behavior, or instructions were verified.'
    ),
    {
      id: 'internal_links',
      status: internalLinks.length >= 2 ? 'ok' : 'warn',
      message:
        internalLinks.length >= 2
          ? `${internalLinks.length} internal links detected.`
          : `Only ${internalLinks.length} internal link${internalLinks.length === 1 ? '' : 's'} detected; add useful links when related content exists.`
    },
    check(
      'summary',
      Boolean(metadata.summary),
      'The source page has a summary.',
      'Write a standalone summary before publishing.'
    ),
    check(
      'taxonomy',
      Boolean(metadata.category) && (metadata.tags || []).length >= 2,
      'Category and at least two tags are set.',
      'Confirm one stable category and two to five concrete tags before publishing.'
    )
  ]
}

function check(id, passed, success, warning) {
  return {
    id,
    status: passed ? 'ok' : 'warn',
    message: passed ? success : warning
  }
}

function hasAudienceSignal(text) {
  return /\b(audience|readers?|prerequisites?|for (?:people|developers|researchers|engineers))\b|\u9762\u5411|\u8bfb\u8005|\u53d7\u4f17|\u9002\u5408|\u524d\u7f6e\u77e5\u8bc6/i.test(
    text
  )
}

function hasCoreClaimSignal(text) {
  if (
    /\b(thesis|core claim|bottom line|tldr|tl;dr|main point|conclusion)\b|\u6838\u5fc3\u4e3b\u5f20|\u4e3b\u8981\u7ed3\u8bba|\u7ed3\u8bba|\u603b\u4e4b|\u6211\u7684\u89c2\u70b9/i.test(
      text
    )
  )
    return true
  return text
    .split(/\n\s*\n/)
    .some(
      paragraph =>
        !/^\s*[#>*-]/.test(paragraph) && paragraph.trim().length >= 100
    )
}

function hasEvidenceSignal(text) {
  return /https?:\/\/|```|\[[^\]]+\]\([^)]+\)|\b(evidence|experiment|benchmark|result|source|dataset|incident|example)\b|\u8bc1\u636e|\u5b9e\u9a8c|\u57fa\u51c6|\u7ed3\u679c|\u6765\u6e90|\u6570\u636e|\u4e8b\u6545|\u4f8b\u5b50/i.test(
    text
  )
}

function hasVersionSignal(text) {
  return /\bv?\d+\.\d+(?:\.\d+)?\b|\b(version|environment|runtime|model|commit)\b|\u7248\u672c|\u73af\u5883|\u8fd0\u884c\u65f6|\u6a21\u578b/i.test(
    text
  )
}

function hasBoundarySignal(text) {
  return /\b(boundar(?:y|ies)|caveat|limitation|known issue|failure mode|alternative|does not apply|not suitable|uncertain)\b|\u8fb9\u754c|\u9650\u5236|\u5c40\u9650|\u9002\u7528|\u4e0d\u9002\u7528|\u5df2\u77e5\u95ee\u9898|\u5931\u8d25\u6a21\u5f0f|\u66ff\u4ee3\u65b9\u6848|\u4e0d\u786e\u5b9a/i.test(
    text
  )
}

function hasVerificationSignal(text) {
  return /\b(verified|tested|reproduced|validation|evaluation|benchmark(?:ed)?)\b|\u9a8c\u8bc1|\u6d4b\u8bd5|\u590d\u73b0|\u68c0\u67e5|\u8bc4\u6d4b|\u57fa\u51c6/i.test(
    text
  )
}

function extractInternalLinks(text) {
  const links = new Set()
  const targets = [...text.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map(
    match => match[1]
  )
  for (const target of targets) {
    if (
      target.startsWith('/') ||
      /^https?:\/\/(?:www\.)?leoqin\.com(?:\/|$)/i.test(target)
    ) {
      links.add(target)
    }
  }
  return [...links]
}

module.exports = {
  CONTENT_TYPES,
  MODE_DEFAULT_CONTENT_TYPE,
  WRITING_STANDARD_VERSION,
  buildPublicationReadiness,
  contentTypeInstructions,
  extractEditorialMetadata,
  extractInternalLinks,
  normalizeContentType,
  resolveContentType
}
