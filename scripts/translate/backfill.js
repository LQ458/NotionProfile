const readline = require('readline')
const notion = require('./notion-client')

function similarity(a, b) {
  if (!a || !b) return 0
  const A = a.toLowerCase().trim()
  const B = b.toLowerCase().trim()
  if (A === B) return 1
  let matches = 0
  for (const ch of new Set(A)) if (B.includes(ch)) matches++
  return matches / Math.max(A.length, B.length, 1)
}

async function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise(resolve => rl.question(question, ans => { rl.close(); resolve(ans) }))
}

async function runBackfill({ databaseId, autoYes = false }) {
  const dbId = databaseId || process.env.NOTION_BLOG_DB_ID
  if (!dbId) throw new Error('NOTION_BLOG_DB_ID not set')

  const all = await notion.queryDatabase(dbId, {
    property: 'type',
    select: { equals: 'Post' }
  })
  console.log(`[backfill] found ${all.length} Post pages`)

  const enriched = all.map(p => ({
    id: p.id,
    title: notion.getProp(p, 'title', 'title') || '',
    slug: notion.getProp(p, 'slug', 'rich_text') || '',
    lang: notion.getProp(p, 'lang', 'select'),
    pairedWith: notion.getProp(p, 'paired_with', 'rich_text') || ''
  }))

  const zh = enriched.filter(p => /[一-鿿]/.test(p.title))
  const en = enriched.filter(p => !/[一-鿿]/.test(p.title) && p.title)
  console.log(`[backfill] zh candidates: ${zh.length}  en candidates: ${en.length}`)

  const matched = new Set()
  for (const z of zh) {
    if (z.pairedWith) continue
    const candidates = en
      .filter(e => !matched.has(e.id) && !e.pairedWith)
      .map(e => ({ ...e, score: Math.max(similarity(z.slug, e.slug), similarity(z.title, e.title)) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)

    if (!candidates.length) continue
    const best = candidates[0]

    console.log(`\n[zh] ${z.title}  (slug: ${z.slug || '—'})`)
    candidates.forEach((c, i) => {
      console.log(`  ${i + 1}. [score=${c.score.toFixed(2)}] ${c.title}  (slug: ${c.slug || '—'})`)
    })

    const ans = autoYes
      ? '1'
      : (await ask(`pair with which? [1-${candidates.length}/n/skip]: `)).trim()
    if (ans === 'n' || ans === 'skip' || ans === '') continue
    const idx = parseInt(ans, 10) - 1
    if (Number.isNaN(idx) || idx < 0 || idx >= candidates.length) continue
    const chosen = candidates[idx]

    await notion.updatePageProperties(z.id, {
      lang: { select: { name: 'zh-CN' } },
      paired_with: { rich_text: [{ type: 'text', text: { content: chosen.id } }] }
    })
    await notion.updatePageProperties(chosen.id, {
      lang: { select: { name: 'en-US' } },
      paired_with: { rich_text: [{ type: 'text', text: { content: z.id } }] }
    })
    matched.add(chosen.id)
    console.log(`  ✓ paired ${z.id.slice(0, 8)} ↔ ${chosen.id.slice(0, 8)}`)
  }

  console.log(`\n[backfill] done. ${matched.size} pairs linked.`)
}

module.exports = { runBackfill }
