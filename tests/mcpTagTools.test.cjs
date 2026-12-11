/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { existsSync, readFileSync } = require('node:fs')
const { createRequire } = require('node:module')
const { dirname, join, resolve } = require('node:path')
const { test } = require('node:test')
const ts = require('typescript')
/* eslint-enable @typescript-eslint/no-require-imports */

const root = join(__dirname, '..')
const TAG_ID = '64b7f0c2a1b2c3d4e5f60718'
const OTHER_ID = '64b7f0c2a1b2c3d4e5f60719'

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

// Registers the tag tools on a fake server with stubbed services, and
// records each service call with the user ID it used.
function setup() {
  const calls = []
  const tags = [
    { _id: TAG_ID, name: 'backend', color: 'blue' },
    { _id: OTHER_ID, name: 'frontend', color: 'pink' }
  ]
  const stubs = {
    '@/env': { env: { BETTER_AUTH_URL: 'https://app.test' } },
    '@/lib/services/tags': {
      listTags: async (userId) => (calls.push(['listTags', userId]), tags),
      updateTag: async (userId, id, input) => {
        calls.push(['updateTag', userId, id, input])
        const tag = tags.find((t) => t._id === id)
        // Like the service, fields left undefined keep their value.
        const set = Object.fromEntries(
          Object.entries(input).filter(([, v]) => v !== undefined)
        )
        return tag ? { ...tag, ...set } : null
      },
      deleteTag: async (userId, id) => (
        calls.push(['deleteTag', userId, id]),
        tags.some((t) => t._id === id)
      )
    }
  }
  const { registerTagTools } = load(
    join(root, 'src/lib/mcp/tagTools.ts'),
    stubs
  )
  const tools = {}
  registerTagTools(
    { registerTool: (name, config, cb) => (tools[name] = { config, cb }) },
    'user-1'
  )
  return { tools, calls }
}

test('tag tools need resumes:write, and only delete is destructive', () => {
  const { tools } = setup()
  assert.deepEqual(Object.keys(tools).sort(), ['delete_tag', 'update_tag'])
  for (const { config } of Object.values(tools)) {
    assert.equal(typeof config.scopeChallenge, 'function')
    assert.equal(config.annotations.readOnlyHint, false)
  }
  assert.equal(tools.delete_tag.config.annotations.destructiveHint, true)
  assert.equal(tools.update_tag.config.annotations.destructiveHint, false)
})

test('update_tag needs a name or a color', () => {
  const { tools } = setup()
  const schema = tools.update_tag.config.inputSchema
  assert.equal(schema.safeParse({ id: TAG_ID }).success, false)
  assert.equal(schema.safeParse({ id: TAG_ID, color: 'teal' }).success, false)
  assert.equal(schema.safeParse({ id: TAG_ID, color: 'red' }).success, true)
  assert.equal(schema.safeParse({ id: 'nope', color: 'red' }).success, false)
})

test('update_tag renames, but not to a name another tag has', async () => {
  const { tools, calls } = setup()
  const taken = await tools.update_tag.cb({ id: TAG_ID, name: 'frontend' })
  assert.equal(taken.isError, true)
  assert.match(taken.content[0].text, /already named frontend/)
  assert.equal(
    calls.some(([op]) => op === 'updateTag'),
    false
  )

  const same = await tools.update_tag.cb({ id: TAG_ID, name: 'backend' })
  assert.equal(same.isError, undefined)

  const renamed = await tools.update_tag.cb({ id: TAG_ID, name: 'infra' })
  assert.deepEqual(renamed.structuredContent, {
    id: TAG_ID,
    name: 'infra',
    color: 'blue'
  })
  assert.ok(calls.every(([, userId]) => userId === 'user-1'))
})

test('update_tag and delete_tag report a missing tag', async () => {
  const { tools } = setup()
  const missing = '64b7f0c2a1b2c3d4e5f60799'
  const updated = await tools.update_tag.cb({ id: missing, color: 'red' })
  assert.match(updated.content[0].text, /No tag with ID/)
  const deleted = await tools.delete_tag.cb({ id: missing })
  assert.match(deleted.content[0].text, /No tag with ID/)
})

test('delete_tag deletes the tag for the signed-in user', async () => {
  const { tools, calls } = setup()
  const result = await tools.delete_tag.cb({ id: TAG_ID })
  assert.deepEqual(result.structuredContent, { id: TAG_ID, deleted: true })
  assert.deepEqual(calls, [['deleteTag', 'user-1', TAG_ID]])
})
