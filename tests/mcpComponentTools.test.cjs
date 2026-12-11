/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { existsSync, readFileSync } = require('node:fs')
const { createRequire } = require('node:module')
const { dirname, join, resolve } = require('node:path')
const { test } = require('node:test')
const ts = require('typescript')
/* eslint-enable @typescript-eslint/no-require-imports */

const root = join(__dirname, '..')
const RESUME_ID = '64b7f0c2a1b2c3d4e5f60718'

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

// Registers the component tools on a fake server with stubbed services.
// `results` replaces a service return; null and false count as replacements.
function setup(results = {}) {
  const calls = []
  const has = (key) => Object.prototype.hasOwnProperty.call(results, key)
  const stubs = {
    '@/env': { env: { BETTER_AUTH_URL: 'https://app.test' } },
    '@/lib/services/tags': { listTags: async () => [] },
    '@/lib/services/resumes': {
      addComponentToResume: async (userId, resumeId, componentId, position) => {
        calls.push({ op: 'add', userId, resumeId, componentId, position })
        if (has('add')) return results.add
        return { status: 'ok', type: 'work', version: 4 }
      }
    },
    '@/lib/services/components': {
      createComponent: async (userId, input) => {
        calls.push({ op: 'create', userId, input })
        if (has('create')) return results.create
        return {
          status: 'created',
          component: { _id: 'c1', type: input.type, content: input.content }
        }
      },
      getComponent: async (userId, id) => {
        calls.push({ op: 'get', userId, id })
        if (has('get')) return results.get
        return { _id: id, type: 'work' }
      },
      updateComponent: async (userId, id, input) => {
        calls.push({ op: 'update', userId, id, input })
        if (has('update')) return results.update
        return {
          status: 'ok',
          component: { _id: id, type: input.type, content: input.content }
        }
      },
      deleteComponent: async (userId, id) => {
        calls.push({ op: 'delete', userId, id })
        if (has('delete')) return results.delete
        return true
      }
    }
  }
  const { registerComponentTools } = load(
    join(root, 'src/lib/mcp/componentTools.ts'),
    stubs
  )
  const tools = {}
  registerComponentTools(
    { registerTool: (name, config, cb) => (tools[name] = { config, cb }) },
    'user-1'
  )
  return { tools, calls }
}

test('component tools are writes and require resumes:write', async () => {
  const { tools } = setup()
  assert.deepEqual(Object.keys(tools).sort(), [
    'add_component_to_resume',
    'create_component',
    'delete_component',
    'update_component'
  ])
  const flags = {
    create_component: { destructiveHint: false, idempotentHint: true },
    update_component: { destructiveHint: true, idempotentHint: true },
    delete_component: { destructiveHint: true, idempotentHint: true },
    add_component_to_resume: { destructiveHint: false, idempotentHint: false }
  }
  for (const [name, expected] of Object.entries(flags)) {
    const { annotations, scopeChallenge } = tools[name].config
    assert.equal(annotations.readOnlyHint, false)
    assert.equal(annotations.openWorldHint, false)
    assert.equal(annotations.destructiveHint, expected.destructiveHint)
    assert.equal(annotations.idempotentHint, expected.idempotentHint)
    const denied = await scopeChallenge({
      request: {},
      authInfo: { scopes: ['resumes:read'] }
    })
    assert.deepEqual(denied.scopes, ['resumes:write'])
    const allowed = await scopeChallenge({
      request: {},
      authInfo: { scopes: ['resumes:write'] }
    })
    assert.equal(allowed, undefined)
  }
  assert.match(
    tools.create_component.config.description,
    /does not change any resume/
  )
  assert.match(tools.update_component.config.description, /type_locked/)
  assert.match(
    tools.delete_component.config.description,
    /does not change resumes that already contain a copy/
  )
  assert.match(tools.add_component_to_resume.config.description, /position/)
  assert.match(tools.add_component_to_resume.config.description, /url/)
})

test('create_component maps each service status', async () => {
  const created = setup()
  const saved = await created.tools.create_component.cb({
    type: 'work',
    content: { company: 'Acme' }
  })
  assert.equal(saved.isError, undefined)
  assert.deepEqual(saved.structuredContent, {
    status: 'created',
    id: 'c1',
    type: 'work',
    content: { company: 'Acme' }
  })
  assert.deepEqual(created.calls[0], {
    op: 'create',
    userId: 'user-1',
    input: { type: 'work', content: { company: 'Acme' } }
  })

  const duplicate = setup({
    create: { status: 'duplicate', duplicateId: 'dup-1' }
  })
  const again = await duplicate.tools.create_component.cb({
    type: 'work',
    content: { company: 'Acme' }
  })
  assert.equal(again.isError, true)
  assert.match(again.content[0].text, /dup-1/)

  const invalid = setup({
    create: {
      status: 'invalid_content',
      error: 'Work Experience requires Company name'
    }
  })
  const rejected = await invalid.tools.create_component.cb({
    type: 'work',
    content: {}
  })
  assert.equal(rejected.isError, true)
  assert.match(rejected.content[0].text, /Company name/)

  const badType = setup({ create: { status: 'invalid_type' } })
  const unknown = await badType.tools.create_component.cb({
    type: 'nope',
    content: {}
  })
  assert.equal(unknown.isError, true)
  assert.match(unknown.content[0].text, /Unknown component type/)
})

test('update_component keeps the stored type and maps service errors', async () => {
  const work = setup()
  const saved = await work.tools.update_component.cb({
    id: 'c1',
    content: { company: 'Acme', name: 'stray' }
  })
  assert.equal(saved.structuredContent.status, 'updated')
  assert.deepEqual(saved.structuredContent.content, { company: 'Acme' })
  assert.deepEqual(
    work.calls.find((call) => call.op === 'update').input,
    { type: 'work', content: { company: 'Acme' } }
  )
  assert.equal(work.calls[0].userId, 'user-1')

  const skill = setup({ get: { _id: 'c1', type: 'skills' } })
  await skill.tools.update_component.cb({
    id: 'c1',
    content: { name: 'TypeScript', company: 'Acme' }
  })
  assert.deepEqual(
    skill.calls.find((call) => call.op === 'update').input.content,
    { name: 'TypeScript' }
  )

  const missing = setup({ get: null })
  const gone = await missing.tools.update_component.cb({
    id: 'c1',
    content: { company: 'Acme' }
  })
  assert.equal(gone.isError, true)
  assert.match(gone.content[0].text, /No component/)
  assert.equal(
    missing.calls.some((call) => call.op === 'update'),
    false
  )

  const badShape = setup()
  const rejected = await badShape.tools.update_component.cb({
    id: 'c1',
    content: { company: 'Acme', highlights: 'nope' }
  })
  assert.equal(rejected.isError, true)
  assert.match(rejected.content[0].text, /highlights/)
  assert.equal(
    badShape.calls.some((call) => call.op === 'update'),
    false
  )

  const locked = setup({ update: { status: 'type_locked' } })
  const typeLocked = await locked.tools.update_component.cb({
    id: 'c1',
    content: { company: 'Acme' }
  })
  assert.equal(typeLocked.isError, true)
  assert.match(typeLocked.content[0].text, /type_locked/)

  const duplicate = setup({
    update: { status: 'duplicate', duplicateId: 'dup-9' }
  })
  const again = await duplicate.tools.update_component.cb({
    id: 'c1',
    content: { company: 'Acme' }
  })
  assert.match(again.content[0].text, /dup-9/)

  const invalid = setup({
    update: { status: 'invalid_content', error: 'Work Experience requires Company name' }
  })
  const empty = await invalid.tools.update_component.cb({
    id: 'c1',
    content: { position: 'Engineer' }
  })
  assert.match(empty.content[0].text, /Company name/)

  const unknown = setup({ get: { _id: 'c1', type: 'profile' } })
  const badType = await unknown.tools.update_component.cb({
    id: 'c1',
    content: { company: 'Acme' }
  })
  assert.equal(badType.isError, true)
  assert.equal(
    unknown.calls.some((call) => call.op === 'update'),
    false
  )
})

test('delete_component removes the library entry only', async () => {
  const { tools, calls } = setup()
  const deleted = await tools.delete_component.cb({ id: 'c1' })
  assert.deepEqual(deleted.structuredContent, { status: 'deleted', id: 'c1' })
  assert.deepEqual(calls[0], { op: 'delete', userId: 'user-1', id: 'c1' })

  const missing = setup({ delete: false })
  const gone = await missing.tools.delete_component.cb({ id: 'c1' })
  assert.equal(gone.isError, true)
  assert.match(gone.content[0].text, /No component/)
})

test('add_component_to_resume copies into the section and returns the editor url', async () => {
  const added = setup()
  const appended = await added.tools.add_component_to_resume.cb({
    resumeId: 'r1',
    componentId: 'c1'
  })
  assert.deepEqual(appended.structuredContent, {
    status: 'added',
    resumeId: 'r1',
    type: 'work',
    version: 4,
    url: 'https://app.test/generator?id=r1'
  })
  assert.deepEqual(added.calls[0], {
    op: 'add',
    userId: 'user-1',
    resumeId: 'r1',
    componentId: 'c1',
    position: undefined
  })

  const inserted = setup()
  await inserted.tools.add_component_to_resume.cb({
    resumeId: 'r1',
    componentId: 'c1',
    position: 0
  })
  assert.equal(inserted.calls[0].position, 0)

  const noComponent = setup({ add: { status: 'component_not_found' } })
  const missingComponent = await noComponent.tools.add_component_to_resume.cb({
    resumeId: 'r1',
    componentId: 'c1'
  })
  assert.equal(missingComponent.isError, true)
  assert.match(missingComponent.content[0].text, /No component/)

  const noResume = setup({ add: { status: 'resume_not_found' } })
  const missingResume = await noResume.tools.add_component_to_resume.cb({
    resumeId: 'r1',
    componentId: 'c1'
  })
  assert.equal(missingResume.isError, true)
  assert.match(missingResume.content[0].text, /No resume/)

  const badType = setup({ add: { status: 'invalid_type' } })
  const rejected = await badType.tools.add_component_to_resume.cb({
    resumeId: 'r1',
    componentId: 'c1'
  })
  assert.equal(rejected.isError, true)
  assert.match(rejected.content[0].text, /cannot be added/)
})

test('input schemas reuse the resume section item shapes', () => {
  const { tools } = setup()
  const create = tools.create_component.config.inputSchema
  const work = create.safeParse({
    type: 'work',
    content: { company: 'Acme', highlights: ['Built it'], extra: true }
  })
  assert.equal(work.success, true)
  assert.deepEqual(work.data.content, {
    company: 'Acme',
    highlights: ['Built it']
  })
  assert.equal(
    create.safeParse({ type: 'work', content: { highlights: 'Built it' } })
      .success,
    false
  )
  assert.equal(create.safeParse({ type: 'profile', content: {} }).success, false)

  const update = tools.update_component.config.inputSchema
  assert.equal(
    update.safeParse({
      id: RESUME_ID,
      content: { company: 'Acme', name: 'TypeScript' }
    }).success,
    true
  )
  assert.equal(
    update.safeParse({ id: RESUME_ID, content: { highlights: 'nope' } }).success,
    false
  )
  assert.equal(update.safeParse({ id: 'nope', content: {} }).success, false)

  const add = tools.add_component_to_resume.config.inputSchema
  assert.equal(
    add.safeParse({
      resumeId: RESUME_ID,
      componentId: RESUME_ID,
      position: 0
    }).success,
    true
  )
  assert.equal(
    add.safeParse({ resumeId: RESUME_ID, componentId: RESUME_ID }).success,
    true
  )
  assert.equal(
    add.safeParse({
      resumeId: RESUME_ID,
      componentId: RESUME_ID,
      position: -1
    }).success,
    false
  )
  assert.equal(
    add.safeParse({ resumeId: 'nope', componentId: RESUME_ID }).success,
    false
  )
})
