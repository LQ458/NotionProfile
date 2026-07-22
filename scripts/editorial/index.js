#!/usr/bin/env node

require('../translate/load-env').loadEnv()

const { spawnSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const {
  API_VERSION,
  createPage,
  fetchBlockTree,
  retrieveMarkdown,
  retrievePage
} = require('./notion-client')
const {
  buildReview,
  formalizeLocally,
  inferReferences,
  validateMarkdown
} = require('./markdown')
const { formalizeWithProvider } = require('./providers')
const {
  extractEditorialMetadata,
  resolveContentType,
  WRITING_STANDARD_VERSION
} = require('./content-standard')
const {
  buildSiblingPageProperties,
  normalizeParent,
  plainTextProperty
} = require('./page-properties')
const {
  createWorkspace,
  readWorkspace,
  resolveWorkspace,
  workspaceFile,
  writeWorkspaceFile
} = require('./workspace')
const { extractIdFromInput, sha256 } = require('./utils')

const MODES = new Set([
  'technical-blog',
  'lesswrong',
  'kernel-notes',
  'ai-safety-note'
])
const BOOLEAN_FLAGS = new Set(['apply', 'help'])

function parseArgs(argv) {
  const args = { _: [], flags: {} }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg.startsWith('--')) {
      const key = arg.slice(2)
      const next = argv[i + 1]
      if (BOOLEAN_FLAGS.has(key)) {
        if (next === 'true' || next === 'false') {
          throw new Error(`--${key} does not accept a value`)
        }
        args.flags[key] = true
        continue
      }
      if (!next || next.startsWith('--')) {
        args.flags[key] = true
      } else {
        args.flags[key] = next
        i++
      }
    } else {
      args._.push(arg)
    }
  }
  return args
}

function help() {
  console.log(`
Notion editorial bridge

Usage:
  yarn editorial:intake <draft-page-id-or-url>
  yarn editorial:formalize <workspace-id> --mode technical-blog|lesswrong|kernel-notes|ai-safety-note [--content-type Article|Guide|Note|Postmortem|Research|Project|Changelog|Opinion] [--audience "technical readers"] [--provider local|deepseek|glm|openai-compatible]
  yarn editorial:diff <workspace-id>
  yarn editorial:create-page <workspace-id> [--apply] [--title "Formalized title"]
  yarn editorial:template ai-safety-note [--out path/to/template.md]

Notes:
  - Intake reads a Notion draft page and writes a local workspace under .tmp/notion-md.
  - Formalize is local by default. Set EDITORIAL_PROVIDER or pass --provider for LLM output.
  - Create-page is dry-run unless --apply is passed.
  - Template prints a messy-draft scaffold you can paste into Notion.
`)
}

function printTemplate(name = 'ai-safety-note', flags = {}) {
  const templateName = name || 'ai-safety-note'
  const fileMap = {
    'ai-safety-note': path.join(__dirname, 'templates', 'ai-safety-note.md'),
    'source-note': path.join(__dirname, 'templates', 'source-note.md')
  }
  const file = fileMap[templateName]
  if (!file) {
    throw new Error(
      `Unknown template: ${templateName}. Options: ${Object.keys(fileMap).join(', ')}`
    )
  }

  const content = fs.readFileSync(file, 'utf8')
  if (flags.out && typeof flags.out === 'string') {
    const outPath = path.resolve(process.cwd(), flags.out)
    fs.writeFileSync(outPath, content)
    console.log(`[ok] wrote template: ${outPath}`)
    return
  }

  console.log(content)
}

async function intake(pageInput) {
  const pageId = extractIdFromInput(pageInput)
  const dir = createWorkspace(pageId)

  console.log(`[intake] fetching page ${pageId}`)
  const page = await retrievePage(pageId)
  const pageMarkdown = await retrieveMarkdown(pageId)
  const blockTree = await fetchBlockTree(pageId)
  const draft = pageMarkdown.markdown || ''
  const refs = inferReferences(draft, process.cwd())
  const title = getPageTitle(page)
  const runId = path.basename(dir)
  const editorial = extractEditorialMetadata(page)

  const manifest = {
    version: 1,
    api_version: API_VERSION,
    run_id: runId,
    workspace_dir: dir,
    created_at: new Date().toISOString(),
    writing_standard_version: WRITING_STANDARD_VERSION,
    status: 'intake',
    editorial,
    source: {
      page_id: pageId,
      title,
      parent: page.parent,
      last_edited_time: page.last_edited_time,
      created_time: page.created_time,
      markdown_hash: sha256(draft),
      markdown_truncated: Boolean(pageMarkdown.truncated),
      unknown_block_ids: pageMarkdown.unknown_block_ids || [],
      block_tree_hash: sha256(blockTree),
      block_inventory: blockInventory(blockTree),
      page
    },
    files: {
      draft: 'draft.md',
      formalized: 'formalized.md',
      refs: 'refs.json',
      review: 'review.md',
      manifest: 'manifest.json',
      backup_blocks: 'backup.blocks.json'
    }
  }

  writeWorkspaceFile(dir, 'draft.md', draft)
  writeWorkspaceFile(dir, 'refs.json', refs)
  writeWorkspaceFile(dir, 'backup.blocks.json', blockTree)
  writeWorkspaceFile(dir, 'manifest.json', manifest)

  console.log(`[ok] workspace: ${dir}`)
  if (
    manifest.source.markdown_truncated ||
    manifest.source.unknown_block_ids.length
  ) {
    console.warn(
      '[warn] Notion markdown export is truncated or has unknown blocks; create-page will refuse until resolved.'
    )
  }
  return dir
}

async function formalize(workspaceInput, flags = {}) {
  const dir = resolveWorkspace(workspaceInput)
  const mode = flags.mode || 'technical-blog'
  if (!MODES.has(mode)) throw new Error(`Invalid mode: ${mode}`)

  const workspace = readWorkspace(dir)
  const refs = inferReferences(workspace.draft, process.cwd())
  const providerName =
    flags.provider || process.env.EDITORIAL_PROVIDER || 'local'
  const editorial = {
    ...extractEditorialMetadata(workspace.manifest.source.page),
    ...(workspace.manifest.editorial || {})
  }
  const contentType = resolveContentType({
    requested: flags['content-type'],
    source: editorial.content_type,
    mode
  })
  editorial.content_type = contentType
  if (flags.audience && typeof flags.audience === 'string') {
    editorial.audience = flags.audience
  }

  let formalized
  let provider = providerName
  let model = null
  const providerResult = await formalizeWithProvider({
    draft: workspace.draft,
    refs,
    mode,
    contentType,
    audience: editorial.audience,
    providerName
  })
  if (providerResult) {
    formalized = providerResult.markdown
    provider = providerResult.provider
    model = providerResult.model
  } else {
    formalized = formalizeLocally(workspace.draft, {
      manifest: workspace.manifest,
      mode,
      refs
    })
    provider = 'local'
  }

  const validation = validateMarkdown(formalized, {
    sourceMarkdown: workspace.draft,
    refs
  })
  const review = buildReview({
    draft: workspace.draft,
    formalized,
    refs,
    mode,
    contentType,
    metadata: editorial,
    provider: model ? `${provider}:${model}` : provider,
    validation
  })

  const manifest = {
    ...workspace.manifest,
    writing_standard_version: WRITING_STANDARD_VERSION,
    editorial,
    status: validation.ok ? 'formalized' : 'formalized_with_validation_errors',
    formalize: {
      mode,
      content_type: contentType,
      audience: editorial.audience || null,
      provider,
      model,
      formalized_at: new Date().toISOString(),
      draft_hash: sha256(workspace.draft),
      formalized_hash: sha256(formalized),
      validation
    }
  }

  writeWorkspaceFile(dir, 'refs.json', refs)
  writeWorkspaceFile(dir, 'formalized.md', formalized)
  writeWorkspaceFile(dir, 'review.md', review)
  writeWorkspaceFile(dir, 'manifest.json', manifest)

  console.log(`[ok] formalized: ${workspaceFile(dir, 'formalized.md')}`)
  console.log(`[ok] review: ${workspaceFile(dir, 'review.md')}`)
  if (!validation.ok) {
    console.warn(
      '[warn] validation failed; create-page will refuse this output.'
    )
  }
}

function showDiff(workspaceInput) {
  const dir = resolveWorkspace(workspaceInput)
  const draft = workspaceFile(dir, 'draft.md')
  const formalized = workspaceFile(dir, 'formalized.md')
  if (!fs.existsSync(formalized)) {
    throw new Error(
      'formalized.md does not exist. Run editorial:formalize first.'
    )
  }

  const diff = spawnSync(
    'git',
    ['--no-pager', 'diff', '--no-index', '--color=always', draft, formalized],
    {
      encoding: 'utf8'
    }
  )
  const output = `${diff.stdout || ''}${diff.stderr || ''}`
  console.log(output || '[diff] no changes')
}

async function createFormalizedPage(workspaceInput, flags = {}) {
  const dir = resolveWorkspace(workspaceInput)
  const workspace = readWorkspace(dir)
  if (!workspace.formalized) {
    throw new Error(
      'formalized.md does not exist. Run editorial:formalize first.'
    )
  }

  const source = workspace.manifest.source
  const title = flags.title || `Formalized: ${source.title || 'Untitled'}`
  const dryRun = !flags.apply
  const editorial = {
    ...extractEditorialMetadata(source.page),
    ...(workspace.manifest.editorial || {})
  }
  const contentType =
    workspace.manifest.formalize?.content_type ||
    editorial.content_type ||
    resolveContentType({ mode: workspace.manifest.formalize?.mode })
  const existingCreatedPage = findExistingCreatedPage(dir, workspace.manifest)
  if (existingCreatedPage) {
    if (dryRun) {
      throw new Error(
        `This workspace already created ${existingCreatedPage.url || existingCreatedPage.id}; start a new intake run for another page`
      )
    }
    console.log('[apply] verifying the page already created by this workspace')
    return verifyAndRecordCreatedPage({
      dir,
      manifest: workspace.manifest,
      created: existingCreatedPage,
      expectedMarkdown: workspace.formalized,
      title,
      contentType
    })
  }
  if (workspace.manifest.status === 'creating_unconfirmed') {
    throw new Error(
      'A previous create request has an unconfirmed outcome. Check Notion and create.lock.json before starting a new intake run; this workspace will not retry automatically.'
    )
  }

  const refs = inferReferences(workspace.draft, process.cwd())
  const validation = validateMarkdown(workspace.formalized, {
    sourceMarkdown: workspace.draft,
    refs
  })
  const formalizer = workspace.manifest.formalize?.model
    ? `${workspace.manifest.formalize.provider}:${workspace.manifest.formalize.model}`
    : workspace.manifest.formalize?.provider || 'manual'
  const review = buildReview({
    draft: workspace.draft,
    formalized: workspace.formalized,
    refs,
    mode: workspace.manifest.formalize?.mode || 'technical-blog',
    contentType,
    metadata: editorial,
    provider: formalizer,
    validation
  })
  const refreshedManifest = {
    ...workspace.manifest,
    writing_standard_version: WRITING_STANDARD_VERSION,
    editorial: { ...editorial, content_type: contentType },
    status: validation.ok ? 'reviewed' : 'reviewed_with_validation_errors',
    formalize: {
      ...(workspace.manifest.formalize || {}),
      content_type: contentType,
      draft_hash: sha256(workspace.draft),
      formalized_hash: sha256(workspace.formalized),
      reviewed_at: new Date().toISOString(),
      validation
    }
  }
  writeWorkspaceFile(dir, 'refs.json', refs)
  writeWorkspaceFile(dir, 'review.md', review)
  writeWorkspaceFile(dir, 'manifest.json', refreshedManifest)
  workspace.manifest = refreshedManifest

  const sourcePage = source.page
  const parent = normalizeParent(source.parent)
  const properties = buildSiblingPageProperties(sourcePage, {
    title,
    mode: workspace.manifest.formalize?.mode,
    refs,
    contentType,
    runId: workspace.manifest.run_id,
    sourcePageId: source.page_id
  })

  if (dryRun) {
    const blockers = collectCreateBlockers({
      validation,
      source,
      draft: workspace.draft
    })
    console.log('[dry-run] would create a new Notion page')
    console.log(`  title: ${title}`)
    console.log(`  parent: ${JSON.stringify(parent)}`)
    console.log(`  content type: ${contentType}`)
    console.log(`  properties: ${Object.keys(properties).join(', ')}`)
    console.log(`  refs: ${summarizeRefs(refs)}`)
    console.log(
      `  safety: ${blockers.length ? `blocked (${blockers.length})` : 'ok'}`
    )
    for (const blocker of blockers) console.log(`    - ${blocker}`)
    console.log('')
    showDiff(dir)
    console.log('\nRun again with --apply to create the page.')
    return
  }

  assertCreateAllowed({ validation, source, draft: workspace.draft })

  console.log('[apply] re-checking source page freshness')
  const freshPage = await retrievePage(source.page_id)
  if (freshPage.last_edited_time !== source.last_edited_time) {
    throw new Error(
      `Source page changed since intake: ${source.last_edited_time} -> ${freshPage.last_edited_time}`
    )
  }

  const freshMarkdown = await retrieveMarkdown(source.page_id)
  if (sha256(freshMarkdown.markdown || '') !== source.markdown_hash) {
    throw new Error('Source markdown hash changed since intake')
  }
  if (freshMarkdown.truncated || freshMarkdown.unknown_block_ids?.length) {
    throw new Error('Fresh source markdown is truncated or has unknown blocks')
  }

  const body = {
    parent,
    properties: buildSiblingPageProperties(freshPage, {
      title,
      mode: workspace.manifest.formalize?.mode,
      refs,
      contentType,
      runId: workspace.manifest.run_id,
      sourcePageId: source.page_id
    }),
    markdown: workspace.formalized
  }

  const attemptManifest = beginCreateAttempt(dir, refreshedManifest, {
    contentType,
    expectedMarkdown: workspace.formalized,
    parent,
    sourcePageId: source.page_id,
    title
  })

  let created
  try {
    created = await createPage(body)
  } catch (error) {
    throw new Error(
      `Create request did not return a page, so its outcome is unconfirmed and this workspace is locked against retries: ${error.message}`
    )
  }
  writeWorkspaceFile(dir, 'created.response.json', created)
  const pendingManifest = {
    ...attemptManifest,
    status: 'created_pending_verification',
    created_page: {
      id: created.id,
      url: created.url,
      title,
      content_type: contentType,
      created_at: new Date().toISOString(),
      verification: null
    }
  }
  writeWorkspaceFile(dir, 'manifest.json', pendingManifest)

  return verifyAndRecordCreatedPage({
    dir,
    manifest: pendingManifest,
    created,
    expectedMarkdown: workspace.formalized,
    title,
    contentType
  })
}

function beginCreateAttempt(
  dir,
  manifest,
  { contentType, expectedMarkdown, parent, sourcePageId, title }
) {
  const startedAt = new Date().toISOString()
  const attempt = {
    started_at: startedAt,
    source_page_id: sourcePageId,
    title,
    content_type: contentType,
    parent,
    formalized_hash: sha256(expectedMarkdown)
  }
  const lockPath = workspaceFile(dir, 'create.lock.json')
  try {
    fs.writeFileSync(lockPath, `${JSON.stringify(attempt, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx'
    })
  } catch (error) {
    if (error.code === 'EEXIST') {
      throw new Error(
        'create.lock.json already exists; this workspace will not issue another create request'
      )
    }
    throw error
  }

  const nextManifest = {
    ...manifest,
    status: 'creating_unconfirmed',
    creation_attempt: attempt
  }
  writeWorkspaceFile(dir, 'manifest.json', nextManifest)
  return nextManifest
}

function assertCreateAllowed({ validation, source, draft }) {
  const blockers = collectCreateBlockers({ validation, source, draft })
  if (blockers.length) {
    throw new Error(`Create-page is blocked: ${blockers.join('; ')}`)
  }
}

function collectCreateBlockers({ validation, source, draft }) {
  const blockers = []
  if (!validation.ok) {
    const summary = validation.issues
      .filter(issue => issue.severity === 'error')
      .map(issue => `${issue.code}: ${issue.message}`)
      .join('; ')
    blockers.push(`formalized markdown is not safe: ${summary}`)
  }
  if (source.markdown_truncated || source.unknown_block_ids?.length) {
    blockers.push('source markdown export was truncated or had unknown blocks')
  }
  if (typeof draft === 'string' && sha256(draft) !== source.markdown_hash) {
    blockers.push(
      'local draft.md changed after intake; edit Notion and run intake again'
    )
  }
  return blockers
}

function findExistingCreatedPage(dir, manifest) {
  if (manifest.created_page?.id) return manifest.created_page
  const responsePath = workspaceFile(dir, 'created.response.json')
  if (!fs.existsSync(responsePath)) return null
  try {
    const response = JSON.parse(fs.readFileSync(responsePath, 'utf8'))
    return response.id ? response : null
  } catch {
    throw new Error('created.response.json exists but is not valid JSON')
  }
}

async function verifyAndRecordCreatedPage({
  dir,
  manifest,
  created,
  expectedMarkdown,
  title,
  contentType
}) {
  let createdMarkdown
  try {
    createdMarkdown = await retrieveMarkdown(created.id)
  } catch (error) {
    throw new Error(
      `Page was created at ${created.url || created.id}, but verification could not fetch it: ${error.message}`
    )
  }
  writeWorkspaceFile(dir, 'created.md', createdMarkdown.markdown || '')
  const verification = verifyCreatedMarkdown(expectedMarkdown, createdMarkdown)
  const nextManifest = {
    ...manifest,
    status: verification.ok ? 'created' : 'created_with_verification_errors',
    created_page: {
      ...(manifest.created_page || {}),
      id: created.id,
      url: created.url,
      title,
      content_type: contentType,
      created_at: manifest.created_page?.created_at || new Date().toISOString(),
      markdown_hash: sha256(createdMarkdown.markdown || ''),
      truncated: Boolean(createdMarkdown.truncated),
      unknown_block_ids: createdMarkdown.unknown_block_ids || [],
      verification
    }
  }
  writeWorkspaceFile(dir, 'manifest.json', nextManifest)

  if (!verification.ok) {
    throw new Error(
      `Page was created at ${created.url || created.id}, but round-trip verification failed: ${verification.issues.map(item => item.message).join('; ')}`
    )
  }

  console.log(`[ok] created page: ${created.url || created.id}`)
}

function verifyCreatedMarkdown(expectedMarkdown, result = {}) {
  const actualMarkdown = result.markdown || ''
  const issues = []
  if (result.truncated) {
    issues.push({
      code: 'created_markdown_truncated',
      message: 'created markdown export is truncated'
    })
  }
  if (result.unknown_block_ids?.length) {
    issues.push({
      code: 'created_unknown_blocks',
      message: `created page has unknown blocks: ${result.unknown_block_ids.join(', ')}`
    })
  }

  const expectedNormalized = normalizeMarkdownForComparison(expectedMarkdown)
  const actualNormalized = normalizeMarkdownForComparison(actualMarkdown)
  if (expectedNormalized !== actualNormalized) {
    issues.push({
      code: 'created_markdown_mismatch',
      message:
        'created markdown does not match the submitted formalized markdown'
    })
  }

  const validation = validateMarkdown(actualMarkdown, {
    sourceMarkdown: expectedMarkdown
  })
  for (const issue of validation.issues.filter(
    item => item.severity === 'error'
  )) {
    if (!issues.some(existing => existing.code === issue.code))
      issues.push(issue)
  }

  return {
    ok: issues.length === 0,
    expected_hash: sha256(expectedNormalized),
    actual_hash: sha256(actualNormalized),
    issues
  }
}

function normalizeMarkdownForComparison(markdown) {
  return String(markdown || '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(line => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim()
}

function summarizeRefs(refs) {
  const markers = refs?.markers || []
  if (!markers.length) return 'none'
  return markers.map(item => `${item.marker}:${item.confidence}`).join(', ')
}

function getPageTitle(page) {
  const titleEntry = Object.values(page.properties || {}).find(
    prop => prop.type === 'title'
  )
  return plainTextProperty(titleEntry) || 'Untitled'
}

function blockInventory(tree) {
  const counts = {}
  function visit(nodes = []) {
    for (const node of nodes) {
      counts[node.type || 'unknown'] = (counts[node.type || 'unknown'] || 0) + 1
      if (node.children) visit(node.children)
    }
  }
  visit(tree.children)
  return counts
}

async function main() {
  const { _: positional, flags } = parseArgs(process.argv.slice(2))
  const command = positional[0]
  if (!command || flags.help) return help()

  const expectedPositionals = {
    intake: 2,
    formalize: 2,
    diff: 2,
    'create-page': 2,
    template: 2
  }
  if (
    expectedPositionals[command] &&
    positional.length > expectedPositionals[command]
  ) {
    throw new Error(
      `Unexpected positional argument: ${positional[expectedPositionals[command]]}`
    )
  }

  if (command === 'intake') return intake(positional[1])
  if (command === 'formalize') return formalize(positional[1], flags)
  if (command === 'diff') return showDiff(positional[1])
  if (command === 'create-page')
    return createFormalizedPage(positional[1], flags)
  if (command === 'template') return printTemplate(positional[1], flags)

  throw new Error(`Unknown command: ${String(command)}`)
}

if (require.main === module) {
  main().catch(err => {
    console.error('FATAL:', err.message || err)
    if (process.env.DEBUG) console.error(err.stack)
    process.exit(1)
  })
}

module.exports = {
  beginCreateAttempt,
  blockInventory,
  collectCreateBlockers,
  createFormalizedPage,
  formalize,
  intake,
  parseArgs,
  printTemplate,
  showDiff,
  verifyCreatedMarkdown
}
