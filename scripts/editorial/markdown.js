const fs = require('fs')
const path = require('path')
const {
  formatPrinciplesForPrompt,
  loadWritingPrinciples
} = require('./writing-principles')
const { buildPublicationReadiness } = require('./content-standard')

const IGNORE_DIRS = new Set([
  '.git',
  '.next',
  '.tmp',
  '.vercel',
  'coverage',
  'node_modules',
  'out',
  'test-results'
])

const CONTAINER_TAGS = [
  'audio',
  'callout',
  'colgroup',
  'column',
  'columns',
  'database',
  'details',
  'file',
  'meeting-notes',
  'mention-agent',
  'mention-data-source',
  'mention-database',
  'mention-page',
  'mention-user',
  'page',
  'pdf',
  'span',
  'summary',
  'synced_block',
  'synced_block_reference',
  'table',
  'td',
  'tr',
  'video'
]

const BLOCKING_TAGS = ['<unknown']

function extractRefMarkers(markdown) {
  const seen = new Map()
  const regex = /\bref\d+\b/gi
  let match
  while ((match = regex.exec(markdown))) {
    const marker = match[0].toLowerCase()
    const start = Math.max(0, match.index - 220)
    const end = Math.min(markdown.length, match.index + marker.length + 220)
    const entry = seen.get(marker) || { marker, occurrences: 0, contexts: [] }
    entry.occurrences += 1
    entry.contexts.push(markdown.slice(start, end).trim())
    seen.set(marker, entry)
  }
  return [...seen.values()]
}

function inferReferences(markdown, repoRoot = process.cwd()) {
  const markers = extractRefMarkers(markdown)
  const files = scanRepoFiles(repoRoot)
  return {
    generated_at: new Date().toISOString(),
    strategy:
      'best-effort inference from nearby text, URLs, paths, and repo filenames',
    markers: markers.map(marker => inferOneMarker(marker, files, repoRoot))
  }
}

function inferOneMarker(marker, files, repoRoot) {
  const context = marker.contexts.join('\n---\n')
  const candidates = []
  const urls = [...context.matchAll(/https?:\/\/[^\s)\]>"]+/g)].map(m => m[0])
  for (const url of urls) {
    candidates.push({
      type: 'url',
      target: url,
      confidence: 'high',
      score: 100,
      reason: 'URL appears near marker'
    })
  }

  const pathHints = extractPathHints(context)
  for (const hint of pathHints) {
    const absolute = path.isAbsolute(hint) ? hint : path.resolve(repoRoot, hint)
    if (fs.existsSync(absolute)) {
      candidates.push({
        type: 'file',
        target: path.relative(repoRoot, absolute) || absolute,
        confidence: 'high',
        score: 90,
        reason: 'Existing file path appears near marker'
      })
    }
  }

  const tokens = tokenizeContext(context)
  const scoredFiles = files
    .map(file => ({
      file,
      score: scoreFile(tokens, file)
    }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)

  for (const item of scoredFiles) {
    candidates.push({
      type: 'file',
      target: item.file,
      confidence: item.score >= 5 ? 'medium' : 'low',
      score: item.score,
      reason: 'Repo path shares tokens with marker context'
    })
  }

  const unique = dedupeCandidates(candidates)
  return {
    ...marker,
    selected: unique[0] || null,
    confidence: unique[0]?.confidence || 'unresolved',
    candidates: unique
  }
}

function extractPathHints(context) {
  const hints = new Set()
  const inlineCode = [...context.matchAll(/`([^`]+)`/g)].map(match => match[1])
  const pathLike = [
    ...context.matchAll(/(?:\.{1,2}\/|\/|[\w.-]+\/)[\w./@-]+\.[A-Za-z0-9]+/g)
  ].map(match => match[0])

  for (const value of [...inlineCode, ...pathLike]) {
    if (!value.startsWith('http') && /[/.]/.test(value)) {
      hints.add(value.replace(/[),.;:]+$/g, ''))
    }
  }
  return [...hints]
}

function tokenizeContext(context) {
  return [
    ...new Set(
      context
        .toLowerCase()
        .replace(/https?:\/\/\S+/g, ' ')
        .split(/[^a-z0-9_./-]+/)
        .filter(token => token.length >= 3 && !/^ref\d+$/.test(token))
    )
  ].slice(0, 80)
}

function scanRepoFiles(root) {
  const files = []
  function visit(dir) {
    if (files.length > 10000) return
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      if (IGNORE_DIRS.has(item.name)) continue
      const full = path.join(dir, item.name)
      if (item.isDirectory()) {
        visit(full)
      } else if (item.isFile()) {
        files.push(path.relative(root, full))
      }
    }
  }
  visit(root)
  return files
}

function scoreFile(tokens, file) {
  const lower = file.toLowerCase()
  const base = path.basename(lower)
  let score = 0
  for (const token of tokens) {
    if (token.length < 3) continue
    if (base.includes(token)) score += 3
    else if (lower.includes(token)) score += 1
  }
  return score
}

function dedupeCandidates(candidates) {
  const seen = new Set()
  const out = []
  for (const candidate of candidates.sort((a, b) => b.score - a.score)) {
    const key = `${candidate.type}:${candidate.target}`
    if (!seen.has(key)) {
      out.push(candidate)
      seen.add(key)
    }
  }
  return out
}

function validateMarkdown(markdown, opts = {}) {
  const issues = []
  const fenceCount = markdown
    .split('\n')
    .filter(line => /^```/.test(line.trim())).length
  if (fenceCount % 2 !== 0) {
    issues.push({
      severity: 'error',
      code: 'malformed_code_fence',
      message: 'Unbalanced fenced code blocks'
    })
  }

  const structuralMarkdown = stripFencedCode(markdown)

  for (const tag of CONTAINER_TAGS) {
    const open = countOpeningTags(structuralMarkdown, tag)
    const close = countClosingTags(structuralMarkdown, tag)
    if (open !== close) {
      issues.push({
        severity: 'error',
        code: 'malformed_notion_tag',
        message: `Unbalanced <${tag}> tags: ${open} opening, ${close} closing`
      })
    }
  }

  for (const tag of BLOCKING_TAGS) {
    if (structuralMarkdown.includes(tag)) {
      issues.push({
        severity: 'error',
        code: 'unsupported_markdown_block',
        message: `Unsupported or risky Notion markdown marker found: ${tag}`
      })
    }
  }

  if (opts.sourceMarkdown) {
    const missing = findMissingProtectedRegions(opts.sourceMarkdown, markdown)
    for (const item of missing) {
      issues.push({
        severity: 'error',
        code: 'protected_region_changed',
        message: `${item.type} from draft is missing in formalized output`,
        preview: item.preview
      })
    }

    for (const item of findRemovedUncertainRefs(
      opts.sourceMarkdown,
      markdown,
      opts.refs
    )) {
      issues.push({
        severity: 'error',
        code: 'uncertain_ref_removed',
        message: `${item.marker} is ${item.confidence} and must remain visibly flagged`
      })
    }

    for (const url of findNewExternalUrls(
      opts.sourceMarkdown,
      markdown,
      opts.refs
    )) {
      issues.push({
        severity: 'error',
        code: 'new_external_url',
        message: `External URL was introduced without support in the source draft: ${url}`
      })
    }
  }

  return {
    ok: !issues.some(issue => issue.severity === 'error'),
    issues
  }
}

function stripFencedCode(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, '')
}

function countOpeningTags(markdown, tag) {
  const regex = new RegExp(`<${tag}(?=[\\s>])[^>]*>`, 'g')
  return (markdown.match(regex) || []).filter(item => !/\/\s*>$/.test(item))
    .length
}

function countClosingTags(markdown, tag) {
  return (markdown.match(new RegExp(`</${tag}>`, 'g')) || []).length
}

function extractProtectedRegions(markdown) {
  return [
    ...extractMatches(markdown, /```[\s\S]*?```/g, 'code fence'),
    ...extractMatches(
      markdown,
      /(^|\n)\$\$[\s\S]*?\$\$(?=\n|$)/g,
      'math block'
    ),
    ...extractMatches(markdown, /https?:\/\/[^\s)\]>"]+/g, 'url')
  ]
}

function extractMatches(markdown, regex, type) {
  return [...markdown.matchAll(regex)]
    .map(match => String(match[0]).trim())
    .filter(Boolean)
    .map(text => ({ type, text, preview: text.slice(0, 120) }))
}

function findMissingProtectedRegions(source, edited) {
  const missing = []
  const regions = dedupeProtected(extractProtectedRegions(source))
  for (const region of regions) {
    if (!edited.includes(region.text)) missing.push(region)
  }
  return missing
}

function findRemovedUncertainRefs(source, edited, refs = { markers: [] }) {
  return (refs?.markers || []).filter(item => {
    if (!['low', 'unresolved'].includes(item.confidence)) return false
    const marker = String(item.marker || '')
    if (!marker) return false
    const markerPattern = new RegExp(`\\b${escapeRegExp(marker)}\\b`, 'i')
    return markerPattern.test(source) && !markerPattern.test(edited)
  })
}

function findNewExternalUrls(source, edited, refs = { markers: [] }) {
  const allowed = new Set(extractUrls(source))
  for (const marker of refs?.markers || []) {
    for (const candidate of marker.candidates || []) {
      if (candidate.type === 'url' && candidate.target) {
        allowed.add(candidate.target)
      }
    }
  }

  return extractUrls(edited).filter(
    url => !allowed.has(url) && !isInternalUrl(url)
  )
}

function extractUrls(markdown) {
  return unique(markdown.match(/https?:\/\/[^\s)\]>\"]+/g) || [])
}

function isInternalUrl(url) {
  return /^https?:\/\/(?:www\.)?leoqin\.com(?:\/|$)/i.test(url)
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function dedupeProtected(regions) {
  const seen = new Set()
  return regions.filter(region => {
    const key = `${region.type}:${region.text}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function formalizeLocally(draft, { manifest, mode }) {
  const title = manifest?.source?.title || 'Untitled'
  const modeHeading =
    {
      'technical-blog': 'Overview',
      lesswrong: 'Thesis And Context',
      'kernel-notes': 'Implementation Notes',
      'ai-safety-note': 'Epistemic Status'
    }[mode] || 'Overview'

  return [
    `# Formalized: ${title}`,
    '',
    `## ${modeHeading}`,
    '',
    draft.trim()
  ].join('\n')
}

function buildReview({
  draft,
  formalized,
  refs,
  mode,
  contentType,
  metadata,
  provider,
  validation
}) {
  const reviewContentType = contentType || 'Article'
  const claimWarnings = compareClaims(draft, formalized)
  const lowConfidence = (refs?.markers || []).filter(item =>
    ['low', 'unresolved'].includes(item.confidence)
  )
  const principles = loadWritingPrinciples()
  const publicationChecks = buildPublicationReadiness({
    draft,
    formalized,
    refs,
    contentType: reviewContentType,
    metadata
  })

  return [
    `# Editorial Review`,
    '',
    `- Mode: ${mode}`,
    `- Content type: ${reviewContentType}`,
    `- Intended audience: ${metadata?.audience || 'not specified'}`,
    `- Formalizer: ${provider}`,
    `- Validation: ${validation.ok ? 'passed' : 'failed'}`,
    `- Writing principles: ${principles.found ? principles.path : `fallback (${principles.path} not found)`}`,
    '',
    '## Writing Principle Reminder',
    '',
    formatPrinciplesForPrompt(principles),
    '',
    '## Publication Readiness',
    '',
    '- These are review warnings, not automatic publication blockers.',
    ...publicationChecks.map(
      item => `- [${item.status}] ${item.id}: ${item.message}`
    ),
    '',
    ...modeReviewSection(mode),
    '',
    '## Reference Confidence',
    '',
    ...(lowConfidence.length
      ? lowConfidence.map(item => `- ${item.marker}: ${item.confidence}`)
      : ['- No low-confidence refs detected.']),
    '',
    '## Changed-Claims Warnings',
    '',
    ...(claimWarnings.length
      ? claimWarnings.map(item => `- ${item}`)
      : ['- No obvious numeric/link claim drift detected.']),
    '',
    '## Validation Issues',
    '',
    ...(validation.issues.length
      ? validation.issues.map(
          item => `- [${item.severity}] ${item.code}: ${item.message}`
        )
      : ['- None.']),
    ''
  ].join('\n')
}

function modeReviewSection(mode) {
  if (mode !== 'ai-safety-note') return []
  return [
    '## AI Safety Review Checklist',
    '',
    '- Is the threat model explicit, or clearly marked as missing?',
    '- Are empirical claims tied to sources instead of vibes?',
    '- Are assumptions, counterarguments, and falsifiers preserved?',
    '- Are eval/control/alignment/security terms defined for the intended reader?',
    '- Did the formalized draft avoid overstating what MCP, evals, tools, or agents can guarantee?'
  ]
}

function compareClaims(source, edited) {
  const warnings = []
  const sourceNumbers = unique(source.match(/\b\d+(?:\.\d+)?%?\b/g) || [])
  const editedNumbers = unique(edited.match(/\b\d+(?:\.\d+)?%?\b/g) || [])
  const missingNumbers = sourceNumbers.filter(n => !editedNumbers.includes(n))
  const newNumbers = editedNumbers.filter(n => !sourceNumbers.includes(n))
  if (missingNumbers.length)
    warnings.push(
      `Numbers missing from formalized output: ${missingNumbers.join(', ')}`
    )
  if (newNumbers.length)
    warnings.push(`New numbers introduced: ${newNumbers.join(', ')}`)

  const sourceUrls = unique(source.match(/https?:\/\/[^\s)\]>"]+/g) || [])
  const editedUrls = unique(edited.match(/https?:\/\/[^\s)\]>"]+/g) || [])
  const missingUrls = sourceUrls.filter(url => !editedUrls.includes(url))
  if (missingUrls.length)
    warnings.push(
      `URLs missing from formalized output: ${missingUrls.join(', ')}`
    )
  return warnings
}

function unique(values) {
  return [...new Set(values)]
}

module.exports = {
  buildReview,
  compareClaims,
  extractProtectedRegions,
  extractRefMarkers,
  findMissingProtectedRegions,
  findNewExternalUrls,
  findRemovedUncertainRefs,
  formalizeLocally,
  inferReferences,
  modeReviewSection,
  validateMarkdown
}
