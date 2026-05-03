const { Client } = require('@notionhq/client')

let _client = null
function client() {
  if (!_client) {
    if (!process.env.NOTION_TOKEN) throw new Error('NOTION_TOKEN not set')
    _client = new Client({ auth: process.env.NOTION_TOKEN })
  }
  return _client
}

function normalizeId(id) {
  const stripped = String(id).replace(/-/g, '')
  if (stripped.length !== 32) throw new Error(`Invalid Notion id: ${id}`)
  return `${stripped.slice(0, 8)}-${stripped.slice(8, 12)}-${stripped.slice(12, 16)}-${stripped.slice(16, 20)}-${stripped.slice(20)}`
}

function extractIdFromInput(input) {
  if (!input) throw new Error('No page id provided')
  const match = String(input).match(/[0-9a-fA-F]{32}/) || String(input).match(/[0-9a-fA-F-]{36}/)
  if (!match) throw new Error(`Could not extract Notion id from: ${input}`)
  return normalizeId(match[0])
}

async function fetchPage(pageId) {
  return client().pages.retrieve({ page_id: pageId })
}

async function fetchAllBlocks(blockId) {
  const blocks = []
  let cursor
  do {
    const res = await client().blocks.children.list({
      block_id: blockId,
      start_cursor: cursor,
      page_size: 100
    })
    blocks.push(...res.results)
    cursor = res.has_more ? res.next_cursor : null
  } while (cursor)
  return blocks
}

async function queryDatabase(databaseId, filter) {
  const results = []
  let cursor
  do {
    const res = await client().databases.query({
      database_id: databaseId,
      start_cursor: cursor,
      filter,
      page_size: 100
    })
    results.push(...res.results)
    cursor = res.has_more ? res.next_cursor : null
  } while (cursor)
  return results
}

async function createPage({ parent, properties, children, cover, icon }) {
  return client().pages.create({ parent, properties, children, cover, icon })
}

async function updatePageProperties(pageId, properties) {
  return client().pages.update({ page_id: pageId, properties })
}

async function appendBlocks(blockId, children) {
  const CHUNK = 100
  for (let i = 0; i < children.length; i += CHUNK) {
    await client().blocks.children.append({
      block_id: blockId,
      children: children.slice(i, i + CHUNK)
    })
  }
}

async function deleteAllChildBlocks(blockId) {
  const existing = await fetchAllBlocks(blockId)
  for (const b of existing) {
    try {
      await client().blocks.delete({ block_id: b.id })
    } catch (err) {
      if (!String(err.message || '').includes('archived')) throw err
    }
  }
}

function getProp(page, name, type) {
  const p = page.properties?.[name]
  if (!p) return null
  switch (type) {
    case 'title':
      return (p.title || []).map(rt => rt.plain_text).join('')
    case 'rich_text':
      return (p.rich_text || []).map(rt => rt.plain_text).join('')
    case 'select':
      return p.select?.name || null
    case 'multi_select':
      return (p.multi_select || []).map(s => s.name)
    case 'checkbox':
      return Boolean(p.checkbox)
    case 'date':
      return p.date || null
    default:
      return p
  }
}

module.exports = {
  client,
  normalizeId,
  extractIdFromInput,
  fetchPage,
  fetchAllBlocks,
  queryDatabase,
  createPage,
  updatePageProperties,
  appendBlocks,
  deleteAllChildBlocks,
  getProp
}
