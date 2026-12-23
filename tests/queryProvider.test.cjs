/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { test } = require('node:test')
const ts = require('typescript')
const { load } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

// The shared loader does not read TSX.
function loadProvider(stubs) {
  const file = join(__dirname, '../src/components/providers/QueryProvider.tsx')
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX
    }
  })
  const exports = {}
  new Function('exports', 'require', outputText)(exports, (name) => stubs[name])
  return exports
}

const PHOTO = '/api/resumes/1/photo?v=2'

test('signing out forgets the photo kept in memory', async (t) => {
  let requests = 0
  t.mock.method(global, 'fetch', async () => {
    requests++
    return new Response('photo')
  })
  const photos = load(join(__dirname, '../src/lib/resumePhoto.ts'), {})
  const cleanups = []
  const store = new Map([['resumePhotoAtom', PHOTO]])
  const atoms = new Proxy({}, { get: (_, name) => name })
  const { QueryProvider } = loadProvider({
    react: {
      createContext: () => ({}),
      useContext() {},
      useState: (create) => [create()],
      useEffect: (effect) => cleanups.push(effect())
    },
    'react/jsx-runtime': { jsx: (type, props) => ({ type, props }) },
    '@tanstack/react-query': {},
    jotai: { useStore: () => store },
    '@/db/auth-client': {
      authClient: { useSession: () => ({ data: { user: { id: 'user-1' } } }) }
    },
    '@/lib/queries': {
      createQueryClient: () => ({ cancelQueries() {}, clear() {} })
    },
    '@/atoms/resume': atoms,
    '@/atoms/formData': atoms,
    '@/atoms/resumeTags': atoms,
    '@/lib/resumePhoto': photos
  })
  const accountCache = QueryProvider({}).props.children
  accountCache.type(accountCache.props)
  await photos.loadPhoto(PHOTO)
  await photos.loadPhoto(PHOTO)
  assert.equal(requests, 1)

  cleanups.forEach((cleanup) => cleanup())
  assert.equal(store.get('resumePhotoAtom'), null)
  await photos.loadPhoto(PHOTO)
  assert.equal(requests, 2)
})
