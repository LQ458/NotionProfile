const path = require('path')
const fs = require('fs')

const notion = require('./notion-client')
const { sha256OfBlocks } = require('./state')
const { translateBlock, richTextToString } = require('./block-mapper')
const { getProvider } = require('./providers')

const GLOSSARY = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'glossary.json'), 'utf8')
)

function flipLang(lang) {
  if (lang === 'zh-CN') return 'en-US'
  if (lang === 'en-US') return 'zh-CN'
  throw new Error(`Unsupported lang: ${lang}`)
}

function buildBudget() {
  const cap = parseInt(process.env.TRANSLATOR_BUDGET_TOKENS_PER_RUN || '500000', 10)
  let usedIn = 0
  let usedOut = 0
  return {
    add(inT, outT) {
      usedIn += inT
      usedOut += outT
      if (usedIn + usedOut > cap) {
        throw new Error(`Token budget exceeded: ${usedIn}+${usedOut}=${usedIn + usedOut} > ${cap}`)
      }
    },
    summary() {
      return { input: usedIn, output: usedOut }
    }
  }
}

async function translateOnePage(pageId, opts = {}) {
  const dryRun = Boolean(opts.dryRun)
  const force = Boolean(opts.force)
  const verbose = Boolean(opts.verbose)
  const log = verbose ? console.log : () => {}

  const provider = getProvider(opts.provider)
  const budget = buildBudget()

  log(`[fetch] page ${pageId}`)
  const page = await notion.fetchPage(pageId)
  const blocks = await notion.fetchAllBlocks(pageId)

  const sourceLang = notion.getProp(page, 'lang', 'select')
  if (!sourceLang) {
    throw new Error(`Page ${pageId} has no lang property — set it (zh-CN or en-US) first.`)
  }
  const targetLang = flipLang(sourceLang)

  const sourceTitle = notion.getProp(page, 'title', 'title') || ''
  const sourceSummary = notion.getProp(page, 'summary', 'rich_text') || ''
  const sourceSlug = notion.getProp(page, 'slug', 'rich_text') || ''
  const pairedWith = notion.getProp(page, 'paired_with', 'rich_text') || ''

  const currentHash = sha256OfBlocks(blocks)
  log(`[hash] ${currentHash.slice(0, 12)}…  (sourceLang=${sourceLang} → ${targetLang})`)

  let targetPageId = pairedWith || null
  let targetExisting = null
  if (targetPageId) {
    try {
      targetExisting = await notion.fetchPage(targetPageId)
    } catch {
      log(`[warn] paired_with ${targetPageId} not retrievable; will create a new one`)
      targetPageId = null
    }
  }

  if (targetExisting && !force) {
    const targetSourceHash = notion.getProp(targetExisting, 'source_hash', 'rich_text') || ''
    if (targetSourceHash === currentHash) {
      console.log(`[skip] ${pageId} — target ${targetPageId} already up-to-date`)
      return { skipped: true }
    }
    if (notion.getProp(targetExisting, 'translation_locked', 'checkbox')) {
      console.log(`[skip] ${pageId} — target ${targetPageId} is translation_locked`)
      return { skipped: true, locked: true }
    }
  }

  async function translateText(text) {
    if (!text || !text.trim()) return { text }
    const result = await provider.translate({
      text,
      sourceLang,
      targetLang,
      glossary: GLOSSARY
    })
    budget.add(result.inputTokens || 0, result.outputTokens || 0)
    return result
  }

  const translatedTitle = sourceTitle.trim()
    ? (await translateText(sourceTitle)).text
    : sourceTitle
  const translatedSummary = sourceSummary.trim()
    ? (await translateText(sourceSummary)).text
    : sourceSummary

  log(`[translate] title="${translatedTitle.slice(0, 60)}…"`)

  const newBlocks = []
  for (const b of blocks) {
    const out = await translateBlock(b, { translateText })
    if (out) newBlocks.push(out)
  }

  const targetSlug = sourceSlug ? `${sourceSlug}` : ''
  const tags = notion.getProp(page, 'tags', 'multi_select') || []
  const category = notion.getProp(page, 'category', 'select')
  const type = notion.getProp(page, 'type', 'select') || 'Post'
  const status = notion.getProp(page, 'status', 'select') || 'Draft'
  const date = notion.getProp(page, 'date', 'date')

  const props = {
    title: { title: [{ type: 'text', text: { content: translatedTitle } }] },
    summary: { rich_text: [{ type: 'text', text: { content: translatedSummary } }] },
    lang: { select: { name: targetLang } },
    paired_with: { rich_text: [{ type: 'text', text: { content: pageId } }] },
    source_hash: { rich_text: [{ type: 'text', text: { content: currentHash } }] },
    type: { select: { name: type } },
    status: { select: { name: status } }
  }
  if (category) props.category = { select: { name: category } }
  if (tags.length) props.tags = { multi_select: tags.map(name => ({ name })) }
  if (targetSlug) props.slug = { rich_text: [{ type: 'text', text: { content: targetSlug } }] }
  if (date && date.start) {
    props.date = { date: { start: date.start, end: date.end || null } }
  }

  if (dryRun) {
    console.log(`[dry-run] would write target page (${targetPageId ? 'update' : 'create'})`)
    console.log(`  title: ${translatedTitle}`)
    console.log(`  blocks: ${newBlocks.length}`)
    console.log(`  budget so far:`, budget.summary())
    return { dryRun: true, blocks: newBlocks.length, budget: budget.summary() }
  }

  if (targetPageId) {
    log(`[update] target ${targetPageId}`)
    await notion.deleteAllChildBlocks(targetPageId)
    await notion.appendBlocks(targetPageId, newBlocks)
    await notion.updatePageProperties(targetPageId, props)
  } else {
    log(`[create] target page in db ${page.parent.database_id}`)
    const created = await notion.createPage({
      parent: { database_id: page.parent.database_id },
      properties: props,
      children: newBlocks.slice(0, 100),
      cover: page.cover || undefined,
      icon: page.icon || undefined
    })
    targetPageId = created.id
    if (newBlocks.length > 100) {
      await notion.appendBlocks(targetPageId, newBlocks.slice(100))
    }
  }

  // Link source → target, refresh source's hash record on itself
  await notion.updatePageProperties(pageId, {
    paired_with: { rich_text: [{ type: 'text', text: { content: targetPageId } }] },
    source_hash: { rich_text: [{ type: 'text', text: { content: currentHash } }] },
    lang: { select: { name: sourceLang } }
  })

  console.log(`[ok] ${pageId} → ${targetPageId}  budget=${JSON.stringify(budget.summary())}`)
  return { ok: true, targetPageId, budget: budget.summary() }
}

async function checkDrift({ databaseId }) {
  const dbId = databaseId || process.env.NOTION_BLOG_DB_ID
  if (!dbId) throw new Error('NOTION_BLOG_DB_ID not set')
  const pages = await notion.queryDatabase(dbId, {
    property: 'lang',
    select: { is_not_empty: true }
  })

  const drifted = []
  for (const page of pages) {
    const lang = notion.getProp(page, 'lang', 'select')
    const pairedWith = notion.getProp(page, 'paired_with', 'rich_text')
    const storedHash = notion.getProp(page, 'source_hash', 'rich_text')
    if (!lang || !pairedWith) continue
    const blocks = await notion.fetchAllBlocks(page.id)
    const currentHash = sha256OfBlocks(blocks)
    if (currentHash !== storedHash) {
      drifted.push({
        pageId: page.id,
        title: notion.getProp(page, 'title', 'title'),
        lang
      })
    }
  }
  return drifted
}

async function findUntranslated({ databaseId }) {
  const dbId = databaseId || process.env.NOTION_BLOG_DB_ID
  if (!dbId) throw new Error('NOTION_BLOG_DB_ID not set')
  return notion.queryDatabase(dbId, {
    and: [
      { property: 'lang', select: { is_not_empty: true } },
      { property: 'paired_with', rich_text: { is_empty: true } },
      { property: 'status', select: { equals: 'Published' } }
    ]
  })
}

module.exports = { translateOnePage, checkDrift, findUntranslated, flipLang }
