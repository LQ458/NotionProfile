#!/usr/bin/env node

require('./load-env').loadEnv()

const {
  notionRequest,
  retrieveMarkdown
} = require('../editorial/notion-client')
const {
  contentVersion,
  normalizePageId,
  versionMatches
} = require('./sync-state')

const DEFAULT_DATA_SOURCES = {
  en: '1561d487-a2a1-810c-b876-000b3b301e0a',
  zh: '1561d487-a2a1-8177-bbbe-000b7f9e0f82'
}

function parseArgs(argv) {
  const args = { _: [], flags: {} }
  for (let i = 0; i < argv.length; i++) {
    const value = argv[i]
    if (!value.startsWith('--')) {
      args._.push(value)
      continue
    }
    const key = value.slice(2)
    const next = argv[i + 1]
    if (!next || next.startsWith('--')) {
      args.flags[key] = true
    } else {
      args.flags[key] = next
      i++
    }
  }
  return args
}

function help() {
  console.log(`
Notion bilingual sync metadata

Automatic translation is disabled. These commands never translate or replace
page content.

Usage:
  yarn sync:status
  yarn sync:stamp <page-id-or-url> [--apply]
  yarn sync:stamp --all [--apply]

Commands:
  status  Read paired pages and report clean, drifted, unstamped, or broken pairs.
  stamp   Store each page's own Markdown version in source_hash. Without --apply,
          this is a dry run. Stamping also locks both pages against legacy writers.
`)
}

function dataSourceIds() {
  return {
    en:
      process.env.NOTION_SYNC_EN_DATA_SOURCE_ID ||
      DEFAULT_DATA_SOURCES.en,
    zh:
      process.env.NOTION_SYNC_ZH_DATA_SOURCE_ID ||
      DEFAULT_DATA_SOURCES.zh
  }
}

function plainText(prop) {
  return (prop?.title || prop?.rich_text || [])
    .map(item => item.plain_text || item.text?.content || '')
    .join('')
}

function pageProperty(page, name) {
  return Object.entries(page.properties || {}).find(
    ([key]) => key.toLowerCase() === name.toLowerCase()
  )?.[1]
}

function pageInfo(page, lang) {
  return {
    id: normalizePageId(page.id),
    lang,
    title: plainText(
      Object.values(page.properties || {}).find(prop => prop.type === 'title')
    ),
    type: pageProperty(page, 'type')?.select?.name || '',
    status:
      pageProperty(page, 'status')?.select?.name ||
      pageProperty(page, 'status')?.status?.name ||
      '',
    pairedWith: normalizeOptionalId(plainText(pageProperty(page, 'paired_with'))),
    storedVersion: plainText(pageProperty(page, 'source_hash')),
    inTrash: Boolean(page.in_trash)
  }
}

function normalizeOptionalId(value) {
  if (!value) return ''
  try {
    return normalizePageId(value)
  } catch {
    return String(value)
  }
}

async function queryAllPages(dataSourceId, lang) {
  const pages = []
  let cursor
  do {
    const response = await notionRequest(
      'POST',
      `/v1/data_sources/${dataSourceId}/query`,
      {
        body: {
          page_size: 100,
          ...(cursor ? { start_cursor: cursor } : {})
        }
      }
    )
    pages.push(...(response.results || []).map(page => pageInfo(page, lang)))
    cursor = response.has_more ? response.next_cursor : null
  } while (cursor)
  return pages.filter(page => !page.inTrash)
}

async function loadPublishedPosts() {
  const ids = dataSourceIds()
  const [en, zh] = await Promise.all([
    queryAllPages(ids.en, 'en'),
    queryAllPages(ids.zh, 'zh')
  ])
  return [...en, ...zh].filter(
    page => page.type === 'Post' && page.status === 'Published'
  )
}

function collectPairs(pages) {
  const byId = new Map(pages.map(page => [page.id, page]))
  const pairs = []
  const seen = new Set()
  const broken = []
  const unpaired = []

  for (const page of pages) {
    if (!page.pairedWith) {
      unpaired.push(page)
      continue
    }
    const target = byId.get(page.pairedWith)
    if (!target || target.pairedWith !== page.id || target.lang === page.lang) {
      broken.push({ page, target })
      continue
    }
    const key = [page.id, target.id].sort().join(':')
    if (seen.has(key)) continue
    seen.add(key)
    pairs.push(page.lang === 'en' ? { en: page, zh: target } : { en: target, zh: page })
  }

  return { pairs, broken, unpaired }
}

async function inspectPair(pair) {
  const result = { en: pair.en, zh: pair.zh }
  for (const lang of ['en', 'zh']) {
    const page = pair[lang]
    const markdown = await retrieveMarkdown(page.id)
    if (markdown.truncated || markdown.unknown_block_ids?.length) {
      result[`${lang}State`] = 'unsafe-export'
      continue
    }
    const text = markdown.markdown || ''
    result[`${lang}Version`] = contentVersion(text)
    result[`${lang}State`] = page.storedVersion
      ? versionMatches(text, page.storedVersion)
        ? 'clean'
        : 'drifted'
      : 'unstamped'
  }
  return result
}

async function status() {
  const pages = await loadPublishedPosts()
  const { pairs, broken, unpaired } = collectPairs(pages)
  let clean = 0
  let drifted = 0
  let unstamped = 0

  for (const pair of pairs) {
    const inspected = await inspectPair(pair)
    const states = [inspected.enState, inspected.zhState]
    let state = 'clean'
    if (states.includes('unsafe-export')) state = 'unsafe-export'
    else if (states.includes('drifted')) state = 'drifted'
    else if (states.includes('unstamped')) state = 'unstamped'

    if (state === 'clean') clean++
    else if (state === 'drifted') drifted++
    else unstamped++

    console.log(`[${state}] ${pair.en.title} <-> ${pair.zh.title}`)
    if (state !== 'clean') {
      console.log(`  en=${inspected.enState} zh=${inspected.zhState}`)
    }
  }

  for (const item of broken) {
    console.log(`[broken] ${item.page.title} -> ${item.page.pairedWith}`)
  }
  for (const page of unpaired) {
    console.log(`[unpaired] [${page.lang}] ${page.title} (${page.id})`)
  }

  console.log(
    `\nSummary: ${pairs.length} pairs; ${clean} clean; ${drifted} drifted; ` +
      `${unstamped} unstamped/unsafe; ${broken.length} broken; ${unpaired.length} unpaired.`
  )

  if (drifted || unstamped || broken.length || unpaired.length) {
    process.exitCode = 2
  }
}

async function stamp(args) {
  const pages = await loadPublishedPosts()
  const { pairs, broken } = collectPairs(pages)
  if (broken.length) {
    throw new Error('Cannot stamp while broken pair relationships exist')
  }

  let selected = pairs
  if (!args.flags.all) {
    if (!args._[1]) throw new Error('Provide a page ID/URL or use --all')
    const pageId = normalizePageId(args._[1])
    selected = pairs.filter(pair => pair.en.id === pageId || pair.zh.id === pageId)
    if (!selected.length) throw new Error(`No reciprocal published pair found for ${pageId}`)
  }

  const apply = Boolean(args.flags.apply)
  for (const pair of selected) {
    const versions = {}
    for (const lang of ['en', 'zh']) {
      const page = pair[lang]
      const markdown = await retrieveMarkdown(page.id)
      if (markdown.truncated || markdown.unknown_block_ids?.length) {
        throw new Error(`${page.title}: Markdown export is truncated or unknown`)
      }
      versions[lang] = contentVersion(markdown.markdown || '')
    }

    console.log(`${apply ? '[stamp]' : '[dry-run]'} ${pair.en.title} <-> ${pair.zh.title}`)
    console.log(`  en=${versions.en.slice(0, 18)}... zh=${versions.zh.slice(0, 18)}...`)
    if (!apply) continue

    await notionRequest('PATCH', `/v1/pages/${pair.en.id}`, {
      body: {
        properties: {
          source_hash: richText(versions.en),
          translation_locked: { checkbox: true }
        }
      }
    })
    await notionRequest('PATCH', `/v1/pages/${pair.zh.id}`, {
      body: {
        properties: {
          source_hash: richText(versions.zh),
          translation_locked: { checkbox: true },
          synced: { checkbox: true }
        }
      }
    })
  }

  if (!apply) console.log('\nRun again with --apply to write version metadata only.')
}

function richText(value) {
  return {
    rich_text: value ? [{ type: 'text', text: { content: value } }] : []
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const command = args._[0]
  if (!command || args.flags.help) return help()
  if (command === 'status') return status()
  if (command === 'stamp') return stamp(args)
  throw new Error(
    `Unknown command "${String(command)}". Automatic translation has been removed; use status or stamp.`
  )
}

if (require.main === module) {
  main().catch(error => {
    console.error('FATAL:', error.message || error)
    if (process.env.DEBUG) console.error(error.stack)
    process.exit(1)
  })
}

module.exports = {
  collectPairs,
  pageInfo,
  parseArgs
}
