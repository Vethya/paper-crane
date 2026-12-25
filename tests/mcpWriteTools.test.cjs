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

// Registers the write tools on a fake server with stubbed services, and
// records which user ID each service call used.
function setup() {
  const calls = []
  const stubs = {
    '@/env': { env: { BETTER_AUTH_URL: 'https://app.test' } },
    '@/lib/services/resumes': {
      createResume: async (userId, input) => (
        calls.push(['createResume', userId, input]),
        { _id: 'new-id', title: input.title }
      ),
      updateResumeFields: async (userId, id, input) => (
        calls.push(['updateResumeFields', userId, id, input]),
        id === 'missing'
          ? { status: 'not_found' }
          : { status: 'ok', resume: { _id: id, title: 'CV', version: 4 } }
      ),
      updateResumeSection: async (userId, id, section, value) => (
        calls.push(['updateResumeSection', userId, id, section, value]),
        id === 'missing'
          ? { status: 'not_found' }
          : {
              status: 'ok',
              resume: { _id: id, title: 'CV', version: 5 }
            }
      ),
      duplicateResume: async (userId, id, title) => (
        calls.push(['duplicateResume', userId, id, title]),
        id === 'missing' ? null : { _id: 'copy-id', title: title ?? 'CV (copy)' }
      ),
      deleteResume: async (userId, id) => (
        calls.push(['deleteResume', userId, id]), id !== 'missing'
      )
    },
    '@/lib/services/tags': {
      listTags: async (userId) => (
        calls.push(['listTags', userId]),
        [{ _id: 't', name: 'eng', color: 'blue' }]
      ),
      createTag: async (userId, input) => (
        calls.push(['createTag', userId, input]),
        { _id: 'tag-id', name: input.name, color: input.color }
      )
    },
    '@/lib/services/components': {}
  }
  const { registerWriteTools } = load(
    join(root, 'src/lib/mcp/writeTools.ts'),
    stubs
  )
  const tools = {}
  registerWriteTools(
    { registerTool: (name, config, cb) => (tools[name] = { config, cb }) },
    'user-1'
  )
  return { tools, calls }
}

test('write tools require resumes:write and mark destructive calls', () => {
  const { tools } = setup()
  assert.deepEqual(Object.keys(tools).sort(), [
    'create_resume',
    'create_tag',
    'delete_resume',
    'duplicate_resume',
    'update_resume',
    'update_resume_section'
  ])
  for (const { config } of Object.values(tools)) {
    assert.equal(config.annotations.readOnlyHint, false)
    assert.equal(config.annotations.openWorldHint, false)
    assert.equal(typeof config.scopeChallenge, 'function')
    assert.deepEqual(
      config.scopeChallenge({ authInfo: { scopes: ['resumes:read'] } }),
      { scopes: ['resumes:write'] }
    )
    assert.equal(
      config.scopeChallenge({
        authInfo: { scopes: ['resumes:read', 'resumes:write'] }
      }),
      undefined
    )
  }
  assert.equal(tools.delete_resume.config.annotations.destructiveHint, true)
  assert.equal(tools.delete_resume.config.annotations.idempotentHint, true)
  assert.equal(
    tools.update_resume_section.config.annotations.destructiveHint,
    true
  )
  assert.equal(tools.update_resume.config.annotations.destructiveHint, false)
  assert.equal(tools.create_resume.config.annotations.destructiveHint, false)
  assert.equal(tools.duplicate_resume.config.annotations.destructiveHint, false)
  assert.equal(tools.create_tag.config.annotations.destructiveHint, false)
  assert.match(
    tools.delete_resume.config.description,
    /explicitly asks to delete/
  )
  assert.match(tools.update_resume_section.config.description, /get_resume/)
  assert.match(tools.update_resume_section.config.description, /does not merge/)
})

test('create_resume returns the new id, title and editor url', async () => {
  const { tools, calls } = setup()
  const created = await tools.create_resume.cb({
    title: 'CV',
    content: { basics: { name: 'Ada' } }
  })
  assert.deepEqual(created.structuredContent, {
    id: 'new-id',
    title: 'CV',
    url: 'https://app.test/generator?id=new-id'
  })
  assert.deepEqual(calls, [
    [
      'createResume',
      'user-1',
      { title: 'CV', content: { basics: { name: 'Ada' } } }
    ]
  ])
})

test('update_resume rejects unknown tags and patches known fields', async () => {
  const { tools, calls } = setup()
  const bad = await tools.update_resume.cb({ id: 'a', tags: ['eng', 'nope'] })
  assert.equal(bad.isError, true)
  assert.match(bad.content[0].text, /nope/)
  assert.match(bad.content[0].text, /Valid tags: eng/)
  assert.equal(
    calls.some((call) => call[0] === 'updateResumeFields'),
    false
  )

  calls.length = 0
  const updated = await tools.update_resume.cb({
    id: 'a',
    title: 'New',
    tags: ['eng'],
    sections: ['profile', 'work'],
    selectedTemplate: 3,
    headings: { work: 'Experience' }
  })
  assert.equal(updated.structuredContent.url, 'https://app.test/generator?id=a')
  assert.equal(updated.structuredContent.version, 4)
  assert.deepEqual(calls[0], ['listTags', 'user-1'])
  assert.deepEqual(calls[1], [
    'updateResumeFields',
    'user-1',
    'a',
    {
      title: 'New',
      tags: ['eng'],
      sections: ['profile', 'work'],
      selectedTemplate: 3,
      headings: { work: 'Experience' }
    }
  ])

  calls.length = 0
  await tools.update_resume.cb({ id: 'a', title: 'Only title' })
  assert.deepEqual(
    calls.map((call) => call[0]),
    ['updateResumeFields']
  )
  const missing = await tools.update_resume.cb({ id: 'missing', title: 'CV' })
  assert.equal(missing.isError, true)
  assert.match(missing.content[0].text, /No resume/)
})

test('update schemas reuse resume content shapes', () => {
  const { tools } = setup()
  const update = tools.update_resume.config.inputSchema
  assert.equal(
    update.safeParse({ id: RESUME_ID, selectedTemplate: 14 }).success,
    true
  )
  assert.equal(
    update.safeParse({ id: RESUME_ID, selectedTemplate: 15 }).success,
    false
  )
  assert.equal(
    update.safeParse({ id: RESUME_ID, sections: ['nope'] }).success,
    false
  )
  assert.equal(update.safeParse({ id: RESUME_ID }).success, false)
  const parsedHeadings = update.safeParse({
    id: RESUME_ID,
    headings: { work: 'Jobs', extra: 'nope' }
  })
  assert.equal(parsedHeadings.success, true)
  assert.deepEqual(parsedHeadings.data.headings, { work: 'Jobs' })

  const section = tools.update_resume_section.config.inputSchema
  const parsed = section.safeParse({
    id: RESUME_ID,
    section: 'work',
    value: [{ company: 'Acme', extra: true }]
  })
  assert.equal(parsed.success, true)
  assert.deepEqual(parsed.data.value, [{ company: 'Acme' }])
  assert.equal(
    section.safeParse({ id: RESUME_ID, section: 'basics', value: [] }).success,
    false
  )
  assert.equal(
    section.safeParse({
      id: RESUME_ID,
      section: 'basics',
      value: { name: 'Ada' }
    }).success,
    true
  )

  const tag = tools.create_tag.config.inputSchema
  assert.equal(tag.safeParse({ name: 'eng' }).data.color, 'gray')
  assert.equal(tag.safeParse({ name: 'eng', color: 'blue' }).data.color, 'blue')
  assert.equal(tag.safeParse({ name: 'eng', color: 'teal' }).success, false)
})

test('update_resume_section replaces one section for this user', async () => {
  const { tools, calls } = setup()
  const work = [{ company: 'Acme', position: 'Engineer' }]
  const updated = await tools.update_resume_section.cb({
    id: 'a',
    section: 'work',
    value: work
  })
  assert.equal(updated.structuredContent.section, 'work')
  assert.equal(updated.structuredContent.version, 5)
  assert.equal(
    updated.structuredContent.url,
    'https://app.test/generator?id=a'
  )
  assert.deepEqual(calls, [['updateResumeSection', 'user-1', 'a', 'work', work]])
  const missing = await tools.update_resume_section.cb({
    id: 'missing',
    section: 'basics',
    value: { name: 'Ada' }
  })
  assert.equal(missing.isError, true)
})

test('duplicate_resume copies into a new resume and links it', async () => {
  const { tools, calls } = setup()
  const copy = await tools.duplicate_resume.cb({ id: 'a', title: 'Alias' })
  assert.deepEqual(copy.structuredContent, {
    id: 'copy-id',
    title: 'Alias',
    url: 'https://app.test/generator?id=copy-id'
  })
  assert.deepEqual(calls, [['duplicateResume', 'user-1', 'a', 'Alias']])
  const missing = await tools.duplicate_resume.cb({ id: 'missing' })
  assert.equal(missing.isError, true)
})

test('delete_resume deletes only when the resume exists', async () => {
  const { tools, calls } = setup()
  const deleted = await tools.delete_resume.cb({ id: 'a' })
  assert.deepEqual(deleted.structuredContent, { id: 'a', deleted: true })
  const missing = await tools.delete_resume.cb({ id: 'missing' })
  assert.equal(missing.isError, true)
  assert.deepEqual(calls, [
    ['deleteResume', 'user-1', 'a'],
    ['deleteResume', 'user-1', 'missing']
  ])
})

test('create_tag stores a tag for the signed-in user', async () => {
  const { tools, calls } = setup()
  const created = await tools.create_tag.cb({ name: 'eng', color: 'blue' })
  assert.deepEqual(created.structuredContent, {
    id: 'tag-id',
    name: 'eng',
    color: 'blue'
  })
  assert.deepEqual(calls, [
    ['createTag', 'user-1', { name: 'eng', color: 'blue' }]
  ])
})
