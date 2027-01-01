/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { join } = require('node:path')
const test = require('node:test')
const { load } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

const RESUME_ID = '64b7f0c2a1b2c3d4e5f60718'

function duplicateRoute({ session = { user: { id: 'user-1' } }, duplicate }) {
  return load(
    join(__dirname, '../src/app/api/resumes/[id]/duplicate/route.ts'),
    {
      '@/lib/auth': { auth: { api: { getSession: async () => session } } },
      '@/lib/services/resumes': { duplicateResume: duplicate }
    }
  )
}

const post = (id = RESUME_ID) => [
  new Request(`http://localhost/api/resumes/${id}/duplicate`, {
    method: 'POST'
  }),
  { params: Promise.resolve({ id }) }
]

test('POST copies the user’s resume and returns the copy', async () => {
  let received
  const { POST } = duplicateRoute({
    duplicate: async (...args) => {
      received = args
      return { _id: 'copy-1', title: 'CV (copy)' }
    }
  })
  const response = await POST(...post())
  assert.equal(response.status, 201)
  assert.deepEqual(await response.json(), { _id: 'copy-1', title: 'CV (copy)' })
  // No title is passed, so the service names it "<title> (copy)".
  assert.deepEqual(received, ['user-1', RESUME_ID])
})

test('POST returns 404 for a missing resume, 400 for a bad id, 401 signed out', async () => {
  const missing = duplicateRoute({ duplicate: async () => null })
  assert.equal((await missing.POST(...post())).status, 404)

  const refuse = async () => {
    throw new Error('duplicated without a check')
  }
  const badId = duplicateRoute({ duplicate: refuse })
  assert.equal((await badId.POST(...post('nope'))).status, 400)

  const signedOut = duplicateRoute({ session: null, duplicate: refuse })
  assert.equal((await signedOut.POST(...post())).status, 401)
})
