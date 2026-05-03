#!/usr/bin/env node
const path = require('path')

require('dotenv').config({ path: path.join(__dirname, '.env') })

const notion = require('./notion-client')
const { translateOnePage, checkDrift, findUntranslated } = require('./pipeline')
const { runBackfill } = require('./backfill')

function parseArgs(argv) {
  const args = { _: [], flags: {} }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith('--')) {
      const key = a.slice(2)
      const next = argv[i + 1]
      if (!next || next.startsWith('--')) {
        args.flags[key] = true
      } else {
        args.flags[key] = next
        i++
      }
    } else {
      args._.push(a)
    }
  }
  return args
}

function help() {
  console.log(`
notion-i18n-translator

Cross-database bidirectional translation between an EN Notion DB and a ZH Notion DB.

Usage:
  yarn translate <page-id-or-url>           translate one page (auto-detects source DB → other DB)
  yarn translate:all                        translate all Published posts that lack paired_with
  yarn translate:check                      list pages whose source has drifted since last sync
  yarn translate:backfill                   interactive cross-DB pairing of existing posts

Flags:
  --dry-run            print what would change, don't write
  --force              re-translate even if source_hash matches
  --include-drafts     in batch mode, also translate Draft posts
  --include-paired     in batch mode, also re-translate posts with paired_with set
  --from <lang>        in batch mode, only translate sources from this lang (zh-CN | en-US)
  --provider X         override TRANSLATOR_PROVIDER (deepseek | glm)
  --verbose            extra logging
  --yes                non-interactive (backfill auto-picks best match if score ≥ 0.4)
  --help               show this message
`)
}

async function main() {
  const argv = process.argv.slice(2)
  const { _: positional, flags } = parseArgs(argv)

  if (flags.help) return help()

  const opts = {
    dryRun: Boolean(flags['dry-run']),
    force: Boolean(flags.force),
    provider: typeof flags.provider === 'string' ? flags.provider : undefined,
    verbose: Boolean(flags.verbose)
  }

  if (flags.batch) {
    const includeDrafts = Boolean(flags['include-drafts'])
    const fromLang = typeof flags.from === 'string' ? flags.from : null
    const includePaired = Boolean(flags['include-paired'])
    const { eligible, skipped } = await findUntranslated({ includeDrafts, fromLang, includePaired })
    console.log(`[batch] scanned ${skipped.total} Post pages across both DBs`)
    console.log(`  ${eligible.length} eligible for translation`)
    console.log(`  ${skipped.alreadyPaired} skipped (already has paired_with — run yarn translate:check for drift)`)
    if (!includeDrafts) {
      console.log(`  ${skipped.notPublished} skipped (status != Published — pass --include-drafts to override)`)
    }
    if (!eligible.length) {
      console.log('\nnothing to do.')
      return
    }
    for (const item of eligible) {
      try {
        await translateOnePage(item.page.id, opts)
      } catch (err) {
        console.error(`[err] ${item.page.id}: ${err.message}`)
      }
    }
    return
  }

  if (flags['check-drift']) {
    const drifted = await checkDrift()
    if (!drifted.length) {
      console.log('[check] no drift detected')
    } else {
      console.log(`[check] ${drifted.length} pages have drifted source content:`)
      for (const d of drifted) {
        console.log(`  ${d.pageId}  [${d.lang}]  ${d.title}`)
      }
    }
    return
  }

  if (flags.backfill) {
    return runBackfill({ autoYes: Boolean(flags.yes) })
  }

  if (!positional.length) {
    help()
    process.exit(1)
  }

  const pageId = notion.extractIdFromInput(positional[0])
  await translateOnePage(pageId, opts)
}

main().catch(err => {
  console.error('FATAL:', err.message || err)
  if (process.env.DEBUG) console.error(err.stack)
  process.exit(1)
})
