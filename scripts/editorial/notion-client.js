const { extractIdFromInput } = require('./utils')

const API_BASE = process.env.NOTION_API_BASE_URL || 'https://api.notion.com'
const API_VERSION = '2026-03-11'
const TRANSIENT = new Set([429, 500, 502, 503, 504, 529])
const MIN_INTERVAL_MS = Number(process.env.EDITORIAL_NOTION_MIN_INTERVAL_MS || 350)

let lastRequestAt = 0

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

function getToken() {
  const token = process.env.NOTION_TOKEN || process.env.NOTION_API_KEY
  if (!token) {
    throw new Error('NOTION_TOKEN is not set. Put it in .env.local.')
  }
  return token
}

async function throttle() {
  const elapsed = Date.now() - lastRequestAt
  if (elapsed < MIN_INTERVAL_MS) {
    await sleep(MIN_INTERVAL_MS - elapsed)
  }
  lastRequestAt = Date.now()
}

async function notionRequest(method, pathname, { body, query } = {}) {
  const token = getToken()
  const url = new URL(pathname, API_BASE)
  if (query) {
    Object.entries(query).forEach(([key, val]) => {
      if (val !== undefined && val !== null) url.searchParams.set(key, String(val))
    })
  }

  let attempt = 0
  while (true) {
    attempt++
    await throttle()

    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Notion-Version': API_VERSION
      },
      body: body ? JSON.stringify(body) : undefined
    })

    const text = await res.text()
    const data = text ? safeJson(text) : {}
    if (res.ok) return data

    const retryAfter = Number(res.headers.get('retry-after') || 0)
    const shouldRetry = TRANSIENT.has(res.status) && attempt < 5
    if (!shouldRetry) {
      const err = new Error(data?.message || `Notion API ${res.status}`)
      err.status = res.status
      err.code = data?.code
      err.body = data
      throw err
    }

    const backoff = retryAfter
      ? retryAfter * 1000
      : Math.min(1000 * 2 ** (attempt - 1), 10000)
    await sleep(backoff)
  }
}

function safeJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return { raw: text }
  }
}

async function retrievePage(pageId) {
  const id = extractIdFromInput(pageId)
  return notionRequest('GET', `/v1/pages/${id}`)
}

async function retrieveMarkdown(pageId) {
  const id = extractIdFromInput(pageId)
  return notionRequest('GET', `/v1/pages/${id}/markdown`)
}

async function retrieveBlockChildren(blockId, startCursor) {
  const id = extractIdFromInput(blockId)
  return notionRequest('GET', `/v1/blocks/${id}/children`, {
    query: { page_size: 100, start_cursor: startCursor }
  })
}

async function fetchAllChildBlocks(blockId) {
  const results = []
  let cursor
  do {
    const res = await retrieveBlockChildren(blockId, cursor)
    results.push(...(res.results || []))
    cursor = res.has_more ? res.next_cursor : null
  } while (cursor)
  return results
}

async function fetchBlockTree(blockId, opts = {}) {
  const maxBlocks = opts.maxBlocks || 5000
  const maxDepth = opts.maxDepth || 12
  let seen = 0

  async function visit(id, depth) {
    if (depth > maxDepth) return { truncated_by_backup_limit: true, children: [] }
    const children = await fetchAllChildBlocks(id)
    seen += children.length
    if (seen > maxBlocks) {
      return { truncated_by_backup_limit: true, children }
    }

    for (const child of children) {
      if (child.has_children && seen <= maxBlocks) {
        child.children = (await visit(child.id, depth + 1)).children
      }
    }

    return { children, truncated_by_backup_limit: seen > maxBlocks }
  }

  return {
    root_id: extractIdFromInput(blockId),
    api_version: API_VERSION,
    fetched_at: new Date().toISOString(),
    ...(await visit(blockId, 0))
  }
}

async function createPage(body) {
  return notionRequest('POST', '/v1/pages', { body })
}

module.exports = {
  API_VERSION,
  createPage,
  fetchBlockTree,
  notionRequest,
  retrieveMarkdown,
  retrievePage
}
