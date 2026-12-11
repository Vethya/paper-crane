/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { existsSync, readFileSync } = require('node:fs')
const { createRequire } = require('node:module')
const { dirname, join, resolve } = require('node:path')
const { test } = require('node:test')
const ts = require('typescript')
/* eslint-enable @typescript-eslint/no-require-imports */

const root = join(__dirname, '..')

function load(filename, stubs) {
  const javascript = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true
    }
  }).outputText
  const exports = {}
  const module = { exports }
  const nativeRequire = createRequire(filename)
  const localRequire = (specifier) => {
    if (specifier in stubs) return stubs[specifier]
    const base = specifier.startsWith('@/')
      ? join(root, 'src', specifier.slice(2))
      : specifier.startsWith('.')
        ? resolve(dirname(filename), specifier)
        : null
    const file = base && `${base}.ts`
    return file && existsSync(file)
      ? load(file, stubs)
      : nativeRequire(specifier)
  }
  new Function('exports', 'require', 'module', javascript)(
    exports,
    localRequire,
    module
  )
  return module.exports
}

// Registers the read tools on a fake server with stubbed services, and
// records which user ID each service call used.
function setup() {
  const calls = []
  const resumes = [
    { _id: 'a', title: 'Backend Engineer', tags: ['eng'], updatedAt: 't1' },
    { _id: 'b', title: 'Designer', tags: [], updatedAt: 't2' }
  ]
  const stubs = {
    '@/env': { env: { BETTER_AUTH_URL: 'https://app.test' } },
    '@/lib/services/resumes': {
      listResumes: async (userId) => (calls.push(userId), resumes),
      getResume: async (userId, id) => (
        calls.push(userId),
        id === 'a' ? { ...resumes[0], content: { basics: {} } } : null
      )
    },
    '@/lib/services/tags': {
      listTags: async (userId) => (
        calls.push(userId),
        [{ _id: 't', name: 'eng', color: 'blue' }]
      )
    },
    '@/lib/services/components': {
      listComponents: async (userId, type) => (
        calls.push(userId),
        { status: 'ok', components: [{ _id: 'c', type, content: {} }] }
      )
    }
  }
  const { registerReadTools } = load(
    join(root, 'src/lib/mcp/readTools.ts'),
    stubs
  )
  const tools = {}
  registerReadTools(
    { registerTool: (name, config, cb) => (tools[name] = { config, cb }) },
    'user-1'
  )
  return { tools, calls }
}

test('read tools are registered as read-only', () => {
  const { tools } = setup()
  assert.deepEqual(Object.keys(tools).sort(), [
    'get_resume',
    'list_components',
    'list_resumes',
    'list_tags'
  ])
  for (const { config } of Object.values(tools))
    assert.equal(config.annotations.readOnlyHint, true)
})

test('list_resumes filters by title text and tag, and links the editor', async () => {
  const { tools, calls } = setup()
  const byText = await tools.list_resumes.cb({ query: 'backend' })
  assert.deepEqual(
    byText.structuredContent.resumes.map((r) => r.id),
    ['a']
  )
  assert.equal(
    byText.structuredContent.resumes[0].url,
    'https://app.test/generator?id=a'
  )
  const byTag = await tools.list_resumes.cb({ tag: 'eng' })
  assert.deepEqual(
    byTag.structuredContent.resumes.map((r) => r.id),
    ['a']
  )
  assert.deepEqual(calls, ['user-1', 'user-1'])
})

test('get_resume returns content, or a readable error when missing', async () => {
  const { tools, calls } = setup()
  const found = await tools.get_resume.cb({ id: 'a' })
  assert.deepEqual(found.structuredContent.content, { basics: {} })
  const missing = await tools.get_resume.cb({ id: 'zzz' })
  assert.equal(missing.isError, true)
  assert.match(missing.content[0].text, /No resume/)
  assert.deepEqual(calls, ['user-1', 'user-1'])
})

test('tags and components are read for the signed-in user only', async () => {
  const { tools, calls } = setup()
  const tags = await tools.list_tags.cb({})
  assert.equal(tags.structuredContent.tags[0].name, 'eng')
  const components = await tools.list_components.cb({ type: 'work' })
  assert.equal(components.structuredContent.components[0].type, 'work')
  assert.deepEqual(calls, ['user-1', 'user-1'])
})
