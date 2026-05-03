const crypto = require('crypto')

function sha256OfBlocks(blocks) {
  const normalized = blocks.map(normalizeForHash).filter(Boolean)
  const hash = crypto.createHash('sha256')
  hash.update(JSON.stringify(normalized))
  return hash.digest('hex')
}

function normalizeForHash(block) {
  const type = block.type
  const data = block[type]
  if (!data) return { type }
  if (data.rich_text) {
    return {
      type,
      text: data.rich_text.map(rt => rt.plain_text || '').join('')
    }
  }
  if (type === 'code') {
    return { type, text: (data.rich_text || []).map(rt => rt.plain_text).join(''), language: data.language }
  }
  if (type === 'image' || type === 'video' || type === 'file') {
    const file = data.file || data.external
    return { type, url: file?.url || '' }
  }
  return { type }
}

const TRANSLATABLE_BLOCK_TYPES = new Set([
  'paragraph',
  'heading_1',
  'heading_2',
  'heading_3',
  'bulleted_list_item',
  'numbered_list_item',
  'quote',
  'callout',
  'toggle',
  'to_do'
])

const COPY_AS_IS_BLOCK_TYPES = new Set([
  'code',
  'equation',
  'image',
  'video',
  'file',
  'pdf',
  'embed',
  'divider',
  'table_of_contents',
  'bookmark',
  'breadcrumb',
  'link_preview',
  'link_to_page',
  'child_page',
  'child_database',
  'synced_block',
  'column_list',
  'column',
  'table',
  'table_row',
  'unsupported'
])

module.exports = {
  sha256OfBlocks,
  TRANSLATABLE_BLOCK_TYPES,
  COPY_AS_IS_BLOCK_TYPES
}
