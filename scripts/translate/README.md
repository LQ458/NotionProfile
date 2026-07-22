# Notion bilingual sync metadata

The blog's English and Chinese pages are edited manually. This workflow does
not translate, create, replace, or delete page content.

It keeps only two pieces of synchronization metadata:

- `paired_with`: the reciprocal Notion page ID in the other language.
- `source_hash`: that page's own normalized Markdown version, stored as
  `md:v1:<sha256>`.

Because each language stores its own content version, editing either page after
the last manual sync produces a precise one-sided drift report. The two hashes
are expected to differ because the pages are written in different languages.

## Commands

```bash
# Read-only: inspect reciprocal pairs and compare current content to stamped versions.
yarn sync:status

# Dry-run the version stamps for every reciprocal Published Post pair.
yarn sync:stamp --all

# Stamp every pair after manually reconciling both languages.
yarn sync:stamp --all --apply

# Stamp one pair by passing either page ID or URL.
yarn sync:stamp <page-id-or-url> --apply
```

`sync:stamp` changes metadata only. It writes `source_hash`, sets
`translation_locked=true` on both pages, and sets `synced=true` when that
property exists in the Chinese data source. It never changes titles, summaries,
tags, dates, slugs, or page bodies.

## Status meanings

- `clean`: both pages still match their own stamped versions.
- `drifted`: at least one page changed after the last manual sync.
- `unstamped`: at least one page has no `md:v1` version yet.
- `broken`: `paired_with` is missing, one-way, points outside the published
  posts, or links two pages in the same language.
- `unpaired`: a Published Post has no counterpart.

The status command exits with code 2 when any pair is not clean or any
Published Post is unpaired. This makes it usable in CI without authorizing
Notion writes.

## Configuration

Only a Notion integration token is required in `.env.local`:

```bash
NOTION_TOKEN=ntn_xxx
```

The repository contains the current English and Chinese data source IDs.
Optional environment overrides are available when the databases move:

```bash
NOTION_SYNC_EN_DATA_SOURCE_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
NOTION_SYNC_ZH_DATA_SOURCE_ID=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

There are no LLM provider, model, concurrency, translation budget, batch
translation, or automatic overwrite settings in the active workflow.
