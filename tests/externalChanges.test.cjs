/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { join } = require('node:path')
const test = require('node:test')
const { load } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

const RESUME_ID = '64b7f0c2a1b2c3d4e5f60718'

function versionRoute(overrides) {
  return load(join(__dirname, '../src/app/api/resumes/[id]/route.ts'), {
    '@/lib/auth': {
      auth: {
        api: {
          getSession: async () =>
            overrides.session === null ? null : { user: { id: 'user-1' } }
        }
      }
    },
    '@/lib/services/resumes': {
      getResumeVersion: overrides.getResumeVersion,
      getResume:
        overrides.getResume ??
        (async () => {
          throw new Error('full resume loaded')
        }),
      updateResume: async () => {
        throw new Error('update')
      },
      deleteResume: async () => {
        throw new Error('delete')
      }
    }
  })
}

const versionRequest = (query = '?fields=version') => [
  new Request(`http://localhost/api/resumes/${RESUME_ID}${query}`),
  { params: Promise.resolve({ id: RESUME_ID }) }
]

test('GET ?fields=version returns only the version', async () => {
  let received
  const { GET } = versionRoute({
    getResumeVersion: async (userId, id) => {
      received = { userId, id }
      return 4
    }
  })
  const response = await GET(...versionRequest())
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { version: 4 })
  assert.deepEqual(received, { userId: 'user-1', id: RESUME_ID })
})

test('GET ?fields=version returns version 0, 404 when missing, 401 signed out', async () => {
  const legacy = versionRoute({ getResumeVersion: async () => 0 })
  assert.deepEqual(await (await legacy.GET(...versionRequest())).json(), {
    version: 0
  })

  const missing = versionRoute({ getResumeVersion: async () => null })
  assert.equal((await missing.GET(...versionRequest())).status, 404)

  const signedOut = versionRoute({
    session: null,
    getResumeVersion: async () => {
      throw new Error('version read without a session')
    }
  })
  assert.equal((await signedOut.GET(...versionRequest())).status, 401)
})

test('GET without fields=version still returns the whole resume', async () => {
  let versionReads = 0
  const { GET } = versionRoute({
    getResumeVersion: async () => (versionReads += 1),
    getResume: async () => ({ title: 'CV', version: 2 })
  })
  const response = await GET(...versionRequest(''))
  assert.equal((await response.json()).title, 'CV')
  assert.equal(versionReads, 0)
})

const sync = load(join(__dirname, '../src/lib/externalChanges.ts'), {})

test('save conflicts reach listeners until they unsubscribe', () => {
  const seen = []
  const stop = sync.subscribeSaveConflicts((id, version) =>
    seen.push([id, version])
  )
  sync.noteSaveConflict('r', 6)
  stop()
  sync.noteSaveConflict('r', 7)
  assert.deepEqual(seen, [['r', 6]])
})

test('the bound saver is found by resume and only its own release clears it', () => {
  const first = { name: 'first' }
  const second = { name: 'second' }
  const releaseFirst = sync.bindSaver('a', first)
  assert.equal(sync.boundSaver('a'), first)
  assert.equal(sync.boundSaver('b'), null)
  const releaseSecond = sync.bindSaver('a', second)
  releaseFirst()
  assert.equal(sync.boundSaver('a'), second)
  releaseSecond()
  assert.equal(sync.boundSaver('a'), null)
})
