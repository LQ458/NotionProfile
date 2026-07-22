const fs = require('fs')
const path = require('path')
const {
  ensureDir,
  extractIdFromInput,
  nowRunId,
  readJson,
  readText,
  writeJson,
  writeText
} = require('./utils')

const WORKSPACE_ROOT = path.join(process.cwd(), '.tmp', 'notion-md')

function pageDir(pageId) {
  return path.join(WORKSPACE_ROOT, extractIdFromInput(pageId).replace(/-/g, ''))
}

function createWorkspace(pageId, runId = nowRunId()) {
  const dir = path.join(pageDir(pageId), runId)
  ensureDir(dir)
  return dir
}

function resolveWorkspace(input) {
  if (!input) throw new Error('Missing workspace id or path')
  const direct = path.resolve(process.cwd(), input)
  if (fs.existsSync(direct) && fs.statSync(direct).isDirectory()) return direct

  const byRun = findWorkspaceByRunId(input)
  if (byRun) return byRun

  try {
    const dir = latestWorkspaceForPage(input)
    if (dir) return dir
  } catch {
    // Not a page id; fall through to the final error.
  }

  throw new Error(`Could not resolve editorial workspace: ${input}`)
}

function latestWorkspaceForPage(pageId) {
  const dir = pageDir(pageId)
  if (!fs.existsSync(dir)) return null
  const runs = fs
    .readdirSync(dir)
    .map(name => path.join(dir, name))
    .filter(item => fs.statSync(item).isDirectory())
    .sort()
  return runs.at(-1) || null
}

function findWorkspaceByRunId(runId) {
  if (!fs.existsSync(WORKSPACE_ROOT)) return null
  for (const page of fs.readdirSync(WORKSPACE_ROOT)) {
    const candidate = path.join(WORKSPACE_ROOT, page, runId)
    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      return candidate
    }
  }
  return null
}

function workspaceFile(dir, name) {
  return path.join(dir, name)
}

function readWorkspace(dir) {
  return {
    dir,
    draft: readText(workspaceFile(dir, 'draft.md')),
    formalized: fs.existsSync(workspaceFile(dir, 'formalized.md'))
      ? readText(workspaceFile(dir, 'formalized.md'))
      : null,
    refs: fs.existsSync(workspaceFile(dir, 'refs.json'))
      ? readJson(workspaceFile(dir, 'refs.json'))
      : null,
    manifest: readJson(workspaceFile(dir, 'manifest.json'))
  }
}

function writeWorkspaceFile(dir, name, content) {
  if (name.endsWith('.json')) {
    writeJson(workspaceFile(dir, name), content)
  } else {
    writeText(workspaceFile(dir, name), content)
  }
}

module.exports = {
  WORKSPACE_ROOT,
  createWorkspace,
  readWorkspace,
  resolveWorkspace,
  workspaceFile,
  writeWorkspaceFile
}
