const {
  formatPrinciplesForPrompt,
  loadWritingPrinciples
} = require('./writing-principles')
const { contentTypeInstructions } = require('./content-standard')

function providerConfig(providerName) {
  const provider = providerName || process.env.EDITORIAL_PROVIDER || 'local'
  if (provider === 'local') return { provider }

  if (provider === 'deepseek') {
    return {
      provider,
      apiKey: process.env.DEEPSEEK_API_KEY,
      baseUrl: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1',
      model:
        process.env.EDITORIAL_MODEL ||
        process.env.DEEPSEEK_MODEL ||
        'deepseek-chat'
    }
  }

  if (provider === 'glm') {
    return {
      provider,
      apiKey: process.env.GLM_API_KEY,
      baseUrl:
        process.env.GLM_BASE_URL || 'https://open.bigmodel.cn/api/paas/v4',
      model:
        process.env.EDITORIAL_MODEL || process.env.GLM_MODEL || 'glm-4-plus'
    }
  }

  if (provider === 'openai-compatible') {
    return {
      provider,
      apiKey: process.env.EDITORIAL_API_KEY,
      baseUrl: process.env.EDITORIAL_BASE_URL,
      model: process.env.EDITORIAL_MODEL
    }
  }

  throw new Error(`Unsupported editorial provider: ${provider}`)
}

async function formalizeWithProvider({
  draft,
  refs,
  mode,
  contentType = 'Article',
  audience,
  providerName
}) {
  const config = providerConfig(providerName)
  if (config.provider === 'local') return null
  if (!config.apiKey || !config.baseUrl || !config.model) {
    throw new Error(
      `Editorial provider ${config.provider} is missing API key, base URL, or model`
    )
  }

  const principles = loadWritingPrinciples()
  const system = [
    'You formalize rough technical blog drafts.',
    'Follow these writing principles:',
    formatPrinciplesForPrompt(principles),
    'Follow this mode-specific editorial brief:',
    modeInstructions(mode),
    `Content type: ${contentType}.`,
    contentTypeInstructions(contentType),
    audience ? `Intended audience: ${audience}.` : '',
    'Use the content-type contract to organize material that exists; never invent missing evidence, versions, steps, results, or links. Leave gaps visible for review.',
    'Preserve the author stance, uncertainty, caveats, examples, and technical claims.',
    'Do not add new ideas, generic elaboration, or filler beyond the author draft.',
    'Do not change code blocks, equations, citations, links, filenames, identifiers, or quoted text.',
    'Resolve informal ref markers only when the provided refs are plausible; otherwise keep the marker and flag uncertainty.',
    'Return markdown only. Do not include process notes outside the post.'
  ]
    .filter(Boolean)
    .join(' ')

  const user = [
    `Editorial mode: ${mode}`,
    `Content type: ${contentType}`,
    audience ? `Intended audience: ${audience}` : '',
    '',
    'Inferred refs JSON:',
    JSON.stringify(refs, null, 2),
    '',
    'Draft markdown:',
    draft
  ]
    .filter(item => item !== '')
    .join('\n')

  const res = await fetch(
    `${config.baseUrl.replace(/\/$/, '')}/chat/completions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user }
        ],
        temperature: Number(process.env.EDITORIAL_TEMPERATURE || 0.2)
      })
    }
  )

  const text = await res.text()
  let data
  try {
    data = JSON.parse(text)
  } catch {
    data = { raw: text }
  }

  if (!res.ok) {
    throw new Error(
      data?.error?.message ||
        data?.message ||
        `Editorial provider returned ${res.status}`
    )
  }

  const content = data?.choices?.[0]?.message?.content
  if (!content) throw new Error('Editorial provider returned no content')
  return {
    provider: config.provider,
    model: config.model,
    markdown: content.trim()
  }
}

function modeInstructions(mode) {
  const instructions = {
    'technical-blog': [
      'Use a clear practical structure for technical readers.',
      'Prefer concrete examples, definitions before jargon, and a short bottom line.',
      'Keep implementation details and code-oriented examples intact.'
    ],
    lesswrong: [
      'Use a thesis-driven essay structure.',
      'Include epistemic status when the draft supports it.',
      'Separate assumptions, objections, implications, and remaining uncertainty.'
    ],
    'kernel-notes': [
      'Use terse, code/file-first notes.',
      'Prefer implementation constraints, invariants, failure modes, and next actions.',
      'Avoid broad narrative unless it clarifies a concrete engineering decision.'
    ],
    'ai-safety-note': [
      'Write for technically literate AI safety readers.',
      'Start with epistemic status, core claim, and why the question matters.',
      'Make the threat model explicit when the draft implies one.',
      'Keep the post source-grounded; label unsupported claims instead of smoothing them over.',
      'Separate evidence from interpretation.',
      'Track assumptions, counterarguments, failure modes, and possible falsifiers.',
      'Preserve uncertainty and do not make stronger safety claims than the draft supports.',
      'Prefer concrete mechanisms, eval implications, agent/tool-use examples, and research notes over generic AI commentary.'
    ]
  }

  return (instructions[mode] || instructions['technical-blog']).join(' ')
}

module.exports = {
  formalizeWithProvider,
  modeInstructions,
  providerConfig
}
