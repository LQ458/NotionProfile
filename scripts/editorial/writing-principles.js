const fs = require('fs')

const DEFAULT_PRINCIPLES_PATH =
  '/Users/LeoQin/Documents/docs/Job/05-assets/writing-principles.md'

const FALLBACK_SUMMARY = [
  'Write in the flow of thought, like talking from one idea to the next.',
  'Keep the human rhythm, openings, endings, uncertainty, and emotional logic.',
  'Do not ask AI to add new ideas, generic elaboration, or filler.',
  'Use AI after the human shape exists: organize messy structure or support paragraph middles.',
  'AI may sharpen transitions, group ideas, and add factual/connective support, but not replace substance.'
]

function loadWritingPrinciples(filePath = process.env.EDITORIAL_WRITING_PRINCIPLES_PATH) {
  const path = filePath || DEFAULT_PRINCIPLES_PATH
  if (!fs.existsSync(path)) {
    return {
      path,
      found: false,
      summary: FALLBACK_SUMMARY,
      raw: ''
    }
  }

  const raw = fs.readFileSync(path, 'utf8')
  return {
    path,
    found: true,
    summary: adaptPrinciples(raw),
    raw
  }
}

function adaptPrinciples(raw) {
  const text = String(raw || '')
  if (!text.trim()) return FALLBACK_SUMMARY

  return [
    'Preserve the author’s live thought-flow: the writing should move like natural speech from one idea to the next.',
    'Do not add new ideas, generic paragraphs, or AI-made expansion that dilutes the author’s voice.',
    'Use AI only after the human draft shape exists.',
    'For paragraph-middle support, keep the human first and last sentences and only improve factual support or connective reasoning in between.',
    'For organization support, reorder sections, sharpen transitions, and group ideas without changing substance, claims, or emotional logic.'
  ]
}

function formatPrinciplesForPrompt(principles = loadWritingPrinciples()) {
  return principles.summary.map(item => `- ${item}`).join('\n')
}

module.exports = {
  DEFAULT_PRINCIPLES_PATH,
  FALLBACK_SUMMARY,
  adaptPrinciples,
  formatPrinciplesForPrompt,
  loadWritingPrinciples
}
