# notion-i18n-translator

Bidirectional auto-translation between zh-CN and en-US for NotionNext-powered blogs.

## How it works

1. Each post in your Notion DB gets a `lang` property and a `paired_with` UUID.
2. The translator reads a source post, runs each translatable block through a Chinese LLM provider (DeepSeek or GLM), and creates/updates the paired post in the other language.
3. Code blocks, equations, embeds, and links are preserved verbatim.
4. A SHA-256 of source content (`source_hash`) detects drift; manual edits to a translated post are protected by `translation_locked`.

## Required Notion DB schema

The DB must have these properties (already added to `Leo Qin's Blog`):
- `lang` (select: `zh-CN`, `en-US`)
- `paired_with` (text — UUID of the twin page)
- `translation_locked` (checkbox)
- `source_hash` (text)

## Setup

```bash
cp scripts/translate/.env.example scripts/translate/.env
# Fill in NOTION_TOKEN, NOTION_BLOG_DB_ID, DEEPSEEK_API_KEY (or GLM_API_KEY)
yarn install   # installs @notionhq/client + dotenv
```

## Usage

```bash
# Translate a single page (auto-detects source lang from `lang` property)
yarn translate <page-id-or-url>

# Translate every Published page that has lang set but no paired_with
yarn translate:all

# Detect drift: list pages where source_hash no longer matches current content
yarn translate:check

# Interactive back-fill: pair up your existing manually-translated posts
yarn translate:backfill

# Force re-translation, ignoring source_hash skip
yarn translate <page-id> --force

# Dry run: print what would change, don't write to Notion
yarn translate <page-id> --dry-run
```

## Providers

Set `TRANSLATOR_PROVIDER` to `deepseek` (default) or `glm`.
- **DeepSeek** (`deepseek-chat`): OpenAI-compatible, ~$0.27/M input, $1.10/M output. Best zh↔en bilingual quality.
- **GLM-4.6** (Zhipu): Alternative Chinese provider with native zh-en support.

## Glossary

Edit `glossary.json` to preserve technical terms (e.g., `Notion`, `LLM`, `Hooks`) verbatim.

## Cost estimate

A 1500-word blog post is ~5K input + 5K output tokens ≈ **$0.10/post on DeepSeek**.

## Architecture

```
index.js          — CLI entry (commander-style)
pipeline.js       — fetch → diff → translate → write
notion-client.js  — typed wrappers around @notionhq/client
block-mapper.js   — per-block-type translation logic
state.js          — sha256, paired_with link helpers
glossary.json     — term-preservation map
backfill.js       — interactive pairing tool
providers/
  index.js        — provider selector
  deepseek.js
  glm.js
```

## Contributing upstream

This module is intentionally generic — no NotionNext-specific imports. To upstream into `tangly1024/NotionNext`, copy `scripts/translate/` and document the required DB schema additions in NotionNext's docs.
