/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
// Shared stubs for the service tests: fake models, connectDB and sessions.
const assert = require('node:assert/strict')
const { existsSync, readFileSync } = require('node:fs')
const { createRequire } = require('node:module')
const { dirname, join, resolve } = require('node:path')
const ts = require('typescript')
/* eslint-enable @typescript-eslint/no-require-imports */

const root = join(__dirname, '..')
const compiled = new Map()

function load(filename, stubs) {
  let javascript = compiled.get(filename)
  if (!javascript) {
    javascript = ts.transpileModule(readFileSync(filename, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true
      }
    }).outputText
    compiled.set(filename, javascript)
  }
  const module = { exports: {} }
  const nativeRequire = createRequire(filename)
  const localRequire = (specifier) => {
    if (Object.prototype.hasOwnProperty.call(stubs, specifier))
      return stubs[specifier]
    const base = specifier.startsWith('@/')
      ? join(root, 'src', specifier.slice(2))
      : specifier.startsWith('.')
        ? resolve(dirname(filename), specifier)
        : null
    const file = base ? (base.endsWith('.ts') ? base : `${base}.ts`) : null
    return file && existsSync(file)
      ? load(file, stubs)
      : nativeRequire(specifier)
  }
  new Function('exports', 'require', 'module', javascript)(
    module.exports,
    localRequire,
    module
  )
  return module.exports
}

function chain(value, meta) {
  const query = Promise.resolve(value)
  query.sort = (sort) => {
    if (meta) meta.sort = sort
    return query
  }
  query.lean = () => query
  return query
}

// Keeps only the selected fields, as Mongoose does. Always keeps _id.
function project(doc, fields) {
  if (!doc || !fields) return doc
  const entries =
    typeof fields === 'string'
      ? fields
          .split(' ')
          .map((name) => (name[0] === '-' ? [name.slice(1), 0] : [name, 1]))
      : Object.entries(fields)
  const names = entries.map(([name]) => name)
  const including = entries.some(([, on]) => on)
  // A nested path such as content.basics.name keeps all of `content`.
  const selected = (name) =>
    names.some((path) => path === name || path.startsWith(`${name}.`))
  return Object.fromEntries(
    Object.entries(doc).filter(
      ([name]) => name === '_id' || selected(name) === including
    )
  )
}

function collection(fallback = {}) {
  const calls = []
  const queued = {}
  const take = (op, orElse) => {
    const list = queued[op]
    return list && list.length ? list.shift() : orElse
  }
  return {
    calls,
    queue(op, value) {
      ;(queued[op] ??= []).push(value)
    },
    /** Queues both versions, so the options of the update decide which returns. */
    queueUpdate(before, after) {
      this.queue('findOneAndUpdate', { before, after })
    },
    find(filter, projection) {
      const meta = { op: 'find', filter, projection, sort: null }
      calls.push(meta)
      const docs = take('find', fallback.find ?? [])
      return chain(
        docs.map((doc) => project(doc, projection)),
        meta
      )
    },
    findOne(filter, projection) {
      calls.push({ op: 'findOne', filter, projection })
      return chain(project(take('findOne', null), projection))
    },
    findOneAndUpdate(filter, update, options) {
      calls.push({ op: 'findOneAndUpdate', filter, update, options })
      const next = take('findOneAndUpdate', null)
      const returnsNew = options?.new || options?.returnDocument === 'after'
      const doc =
        next && 'before' in next ? next[returnsNew ? 'after' : 'before'] : next
      return chain(project(doc, options?.select))
    },
    findOneAndDelete(filter, options) {
      calls.push({ op: 'findOneAndDelete', filter, options })
      return chain(take('findOneAndDelete', null))
    },
    exists(filter) {
      calls.push({ op: 'exists', filter })
      return Promise.resolve(take('exists', null))
    },
    create(doc) {
      calls.push({ op: 'create', doc })
      return Promise.resolve(take('create', { _id: 'created', ...doc }))
    },
    updateOne(filter, update) {
      calls.push({ op: 'updateOne', filter, update })
      return Promise.resolve(take('updateOne', {}))
    },
    updateMany(filter, update, options) {
      calls.push({ op: 'updateMany', filter, update, options })
      return Promise.resolve(take('updateMany', {}))
    }
  }
}

function database() {
  const state = { connects: 0, sessions: [] }
  state.connectDB = async () => {
    state.connects += 1
    return {
      async startSession() {
        const session = {
          events: [],
          startTransaction() {
            session.events.push('start')
          },
          async commitTransaction() {
            session.events.push('commit')
          },
          async abortTransaction() {
            session.events.push('abort')
          },
          endSession() {
            session.events.push('end')
          }
        }
        state.sessions.push(session)
        return session
      }
    }
  }
  return state
}

// Photo storage in memory. `calls` is shared with the Resume model, so a test
// can check the order of file and database steps.
function photoStorage(calls) {
  const files = new Map()
  const unused = []
  let next = 0
  const add = (userId, jpeg) => {
    const photoId = `photo-${++next}`
    files.set(`${userId}/${photoId}`, jpeg)
    return photoId
  }
  return {
    files,
    unused,
    logUnused: (photoId) => (error) => {
      if (photoId) unused.push(photoId)
      throw error
    },
    async savePhoto(userId, jpeg) {
      const photoId = add(userId, jpeg)
      calls.push({ op: 'savePhoto', filter: { userId }, photoId })
      return photoId
    },
    async readPhoto(userId, photoId) {
      calls.push({ op: 'readPhoto', filter: { userId }, photoId })
      return files.get(`${userId}/${photoId}`) ?? null
    },
    async copyPhoto(userId, photoId) {
      calls.push({ op: 'copyPhoto', filter: { userId }, photoId })
      const jpeg = files.get(`${userId}/${photoId}`)
      return jpeg ? add(userId, jpeg) : null
    },
    async deletePhoto(userId, photoId) {
      calls.push({ op: 'deletePhoto', filter: { userId }, photoId })
      files.delete(`${userId}/${photoId}`)
    }
  }
}

function tagDoc(fields = {}) {
  const tag = {
    name: 'Old',
    color: 'gray',
    saves: [],
    ...fields,
    async save(options) {
      tag.saves.push(options)
      return tag
    }
  }
  return tag
}

function harness() {
  const db = database()
  const Resume = collection()
  const Tag = collection()
  const ResumeComponent = collection()
  const photos = photoStorage(Resume.calls)
  const stubs = {
    '@/db': db,
    '@/db/models/resume': { Resume },
    '@/db/models/tag': { Tag },
    '@/db/models/resumeComponent': { ResumeComponent },
    '@/lib/photoStorage': photos
  }
  const service = (name) =>
    load(join(root, 'src/lib/services', `${name}.ts`), stubs)
  return {
    db,
    Resume,
    Tag,
    ResumeComponent,
    photos,
    // Getters so each test file loads only the service it covers.
    get resumes() {
      return service('resumes')
    },
    get tags() {
      return service('tags')
    },
    get components() {
      return service('components')
    }
  }
}

function assertOwned(calls, userId = 'user-1') {
  assert.ok(calls.length > 0, 'expected at least one query')
  for (const call of calls) {
    assert.equal(
      (call.doc ?? call.filter).userId,
      userId,
      `${call.op} is not limited to ${userId}`
    )
  }
}

const writer = { id: 'page-1', revision: 3 }
const defaultContent = {
  headings: {},
  sections: ['profile', 'education', 'work', 'skills', 'projects', 'awards'],
  selectedTemplate: 1
}

function assertRoutesUseService(name) {
  for (const file of ['route.ts', join('[id]', 'route.ts')]) {
    const source = readFileSync(join(root, 'src/app/api', name, file), 'utf8')
    assert.doesNotMatch(source, /from '@\/db/)
    assert.match(source, /from '@\/lib\/services\//)
  }
}

/** Loads a source file with no stubs. */
function loadSource(path) {
  return load(join(root, path), {})
}

module.exports = {
  assertOwned,
  assertRoutesUseService,
  defaultContent,
  harness,
  load,
  loadSource,
  tagDoc,
  writer
}
