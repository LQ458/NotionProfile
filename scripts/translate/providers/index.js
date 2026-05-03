const deepseek = require('./deepseek')
const glm = require('./glm')

function getProvider(name) {
  const which = (name || process.env.TRANSLATOR_PROVIDER || 'deepseek').toLowerCase()
  if (which === 'deepseek') return deepseek
  if (which === 'glm') return glm
  throw new Error(`Unknown TRANSLATOR_PROVIDER: ${which}`)
}

module.exports = { getProvider }
