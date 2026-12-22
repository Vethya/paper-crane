/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { test } = require('node:test')
const { assertOwned, harness, load } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

const ID = '64b7f0c2a1b2c3d4e5f60718'
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])

function route({ user = 'user-1', stored = JPEG, found = true } = {}) {
  const saved = []
  const handlers = load(
    join(__dirname, '../src/app/api/resumes/[id]/photo/route.ts'),
    {
      '@/lib/auth': {
        auth: {
          api: {
            getSession: async () => (user ? { user: { id: user } } : null)
          }
        }
      },
      '@/lib/services/resumes': {
        getResumePhoto: async () => stored,
        setResumePhoto: async (...args) => {
          saved.push(args)
          return found ? { photoId: args[2] ? 'new' : null } : null
        }
      }
    }
  )
  const send = (method, body, id = ID) =>
    handlers[method](
      new Request(`http://localhost/api/resumes/${id}/photo`, { method, body }),
      { params: Promise.resolve({ id }) }
    )
  return { saved, send }
}

test('photo routes need a session and a valid ID', async () => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const body = method === 'PUT' ? JPEG : undefined
    const signedOut = route({ user: null })
    assert.equal((await signedOut.send(method, body)).status, 401)
    assert.equal((await route().send(method, body, 'nope')).status, 400)
    assert.deepEqual(signedOut.saved, [])
  }
})

test('PUT stores a JPEG for this user and rejects anything else', async () => {
  const { saved, send } = route()
  const response = await send('PUT', JPEG)
  assert.deepEqual(await response.json(), { photoId: 'new' })
  assert.deepEqual(saved, [['user-1', ID, JPEG]])

  assert.equal((await send('PUT', Buffer.from('<svg/>'))).status, 400)
  assert.equal((await send('PUT', undefined)).status, 400)
  const large = Buffer.concat([JPEG, Buffer.alloc(300_000)])
  assert.equal((await send('PUT', large)).status, 413)
  assert.equal(saved.length, 1)
})

test('GET returns the photo without letting it be cached', async () => {
  const response = await route().send('GET')
  assert.equal(response.headers.get('content-type'), 'image/jpeg')
  assert.equal(response.headers.get('cache-control'), 'private, no-store')
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), JPEG)
})

test('a missing resume or photo is 404', async () => {
  assert.equal((await route({ stored: null }).send('GET')).status, 404)
  assert.equal((await route({ found: false }).send('PUT', JPEG)).status, 404)
  assert.equal((await route({ found: false }).send('DELETE')).status, 404)
})

test('photo writes are limited to the owner and leave version alone', async () => {
  const { resumes, Resume } = harness()
  Resume.queue('findOneAndUpdate', { _id: ID })
  Resume.queue('findOneAndUpdate', { _id: ID })
  const first = await resumes.setResumePhoto('user-1', ID, JPEG)
  assert.ok(first.photoId)
  assert.deepEqual(await resumes.setResumePhoto('user-1', ID, null), {
    photoId: null
  })
  assert.equal(await resumes.setResumePhoto('user-1', 'gone', JPEG), null)
  assertOwned(Resume.calls)
  assert.deepEqual(Resume.calls[0].update, {
    $set: { photo: JPEG, photoId: first.photoId }
  })
  assert.deepEqual(Resume.calls[1].update, {
    $unset: { photo: 1, photoId: 1 }
  })
})

test('duplicating a resume copies its photo', async () => {
  const { resumes, Resume } = harness()
  Resume.queue('findOne', { title: 'CV', photo: JPEG, photoId: 'p1' })
  await resumes.duplicateResume('user-1', ID)
  assert.equal(Resume.calls[1].doc.photo, JPEG)
  assert.equal(Resume.calls[1].doc.photoId, 'p1')
})

test('normal reads leave the photo out', () => {
  const { Resume } = load(join(__dirname, '../src/db/models/resume.ts'), {})
  assert.equal(Resume.schema.path('photo').options.select, false)
})
