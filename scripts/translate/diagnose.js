#!/usr/bin/env node
const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '.env') })

const { Client } = require('@notionhq/client')

async function main() {
  const token = process.env.NOTION_TOKEN
  const enId = process.env.NOTION_DB_EN_ID
  const zhId = process.env.NOTION_DB_ZH_ID
  if (!token) { console.error('NOTION_TOKEN not set'); process.exit(1) }

  const client = new Client({ auth: token })

  console.log('=== Integration access check ===')
  console.log(`token tail:  …${token.slice(-6)}`)
  console.log(`EN DB target: ${enId || '(unset)'}`)
  console.log(`ZH DB target: ${zhId || '(unset)'}`)
  console.log('')

  try {
    const me = await client.users.me({})
    console.log(`Bot identity: ${me.name || '(none)'}  (${me.bot?.owner?.type || '?'})`)
    console.log('')
  } catch (err) {
    console.error(`Could not read bot identity: ${err.message}`)
  }

  console.log('Searching all databases visible to this integration…')
  const dbs = []
  let cursor
  do {
    const res = await client.search({
      start_cursor: cursor,
      page_size: 100,
      filter: { property: 'object', value: 'database' }
    })
    dbs.push(...res.results)
    cursor = res.has_more ? res.next_cursor : null
  } while (cursor)

  if (!dbs.length) {
    console.log('  → Integration has access to NO databases. Share both DBs with the integration.')
    return
  }

  const norm = id => String(id || '').replace(/-/g, '').toLowerCase()
  console.log(`Databases (${dbs.length}):`)
  for (const db of dbs) {
    const title = (db.title || []).map(t => t.plain_text).join('') || '(untitled)'
    const isEn = norm(db.id) === norm(enId)
    const isZh = norm(db.id) === norm(zhId)
    const tag = isEn ? '[EN]' : isZh ? '[ZH]' : '    '
    console.log(`  ${tag}  ${db.id}  ${title}`)
  }
  console.log('')

  const enOk = dbs.some(db => norm(db.id) === norm(enId))
  const zhOk = dbs.some(db => norm(db.id) === norm(zhId))

  if (enOk && zhOk) {
    console.log('✓ Both DBs accessible. Translator should work.')
  } else {
    if (!enOk) console.log(`✗ EN DB ${enId} not accessible — share it with the integration.`)
    if (!zhOk) console.log(`✗ ZH DB ${zhId} not accessible — share it with the integration.`)
  }
}

main().catch(err => {
  console.error('FATAL:', err.message)
  process.exit(1)
})
