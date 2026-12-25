/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { test } = require('node:test')
const { assertOwned, harness, load } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

const ID = '64b7f0c2a1b2c3d4e5f60718'
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])

// Hides the storage errors that a test causes on purpose.
const quiet = (t) => t.mock.method(console, 'error', () => {})

function route({
  user = 'user-1',
  stored = JPEG,
  found = true,
  enabled = true,
  down = false,
  services
} = {}) {
  const saved = []
  const outage = () => {
    if (down) throw new Error('store is down')
  }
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
      '@/lib/photoStorage': { photosEnabled: () => enabled },
      '@/lib/services/resumes': services ?? {
        getResumePhoto: async () => (outage(), stored),
        setResumePhoto: async (...args) => {
          outage()
          saved.push(args)
          return found ? { photoId: args[2] ? 'new' : null } : null
        }
      }
    }
  )
  const send = (method, body, id = ID, query = '') =>
    handlers[method](
      new Request(`http://localhost/api/resumes/${id}/photo${query}`, {
        method,
        body
      }),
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
  assert.equal(saved.length, 1)
})

test('PUT accepts a photo of exactly 300 KB, and not one byte more', async () => {
  const { saved, send } = route()
  const largest = Buffer.concat([JPEG], 300_000)
  assert.equal((await send('PUT', largest)).status, 200)
  assert.equal(saved[0][2].length, 300_000)
  const tooLarge = Buffer.concat([JPEG], 300_001)
  assert.equal((await send('PUT', tooLarge)).status, 413)
  assert.equal(saved.length, 1)
})

test('GET returns the photo without letting it be cached', async () => {
  const response = await route().send('GET')
  assert.equal(response.headers.get('content-type'), 'image/jpeg')
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(response.headers.get('cache-control'), 'private, no-store')
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), JPEG)
})

test('a missing resume or photo is 404', async () => {
  assert.equal((await route({ stored: null }).send('GET')).status, 404)
  assert.equal((await route({ found: false }).send('PUT', JPEG)).status, 404)
  assert.equal((await route({ found: false }).send('DELETE')).status, 404)
})

test('without storage only PUT is refused', async () => {
  const { saved, send } = route({ enabled: false, stored: null })
  assert.equal((await send('PUT', JPEG)).status, 503)
  assert.deepEqual(saved, [])
  assert.equal((await send('GET')).status, 404)
  assert.equal((await send('DELETE')).status, 204)
})

test('a storage outage is 503', async (t) => {
  quiet(t)
  const { send } = route({ down: true })
  assert.equal((await send('GET')).status, 503)
  assert.equal((await send('PUT', JPEG)).status, 503)
})

test('the photo address never chooses the file', async () => {
  const { resumes, Resume, photos } = harness()
  photos.files.set('user-1/current', JPEG)
  photos.files.set('user-1/other', Buffer.from('other'))
  Resume.queue('findOne', { _id: ID, title: 'CV', photoId: 'current' })
  const { send } = route({ services: resumes })
  const response = await send('GET', undefined, ID, '?v=other')
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), JPEG)
  assertOwned(Resume.calls)
})

const ops = (Resume) => Resume.calls.map((call) => call.op)

test('an upload saves the file, moves the pointer, then deletes the old file', async () => {
  const { resumes, Resume, photos } = harness()
  photos.files.set('user-1/old', JPEG)
  Resume.queue('exists', { _id: ID })
  Resume.queueUpdate(
    { _id: ID, title: 'CV', photoId: 'old' },
    { _id: ID, title: 'CV', photoId: 'photo-1' }
  )
  const { photoId } = await resumes.setResumePhoto('user-1', ID, JPEG)
  assert.deepEqual(ops(Resume), [
    'exists',
    'savePhoto',
    'findOneAndUpdate',
    'deletePhoto'
  ])
  assertOwned(Resume.calls)
  // Leaves version alone.
  assert.deepEqual(Resume.calls[2].update, { $set: { photoId } })
  assert.deepEqual([...photos.files.keys()], [`user-1/${photoId}`])
})

test('removing a photo clears the pointer, then deletes the file', async () => {
  const { resumes, Resume, photos } = harness()
  photos.files.set('user-1/old', JPEG)
  Resume.queue('findOneAndUpdate', { _id: ID, photoId: 'old' })
  assert.deepEqual(await resumes.setResumePhoto('user-1', ID, null), {
    photoId: null
  })
  assert.deepEqual(ops(Resume), ['findOneAndUpdate', 'deletePhoto'])
  assert.deepEqual(Resume.calls[0].update, { $unset: { photoId: 1 } })
  assert.equal(photos.files.size, 0)
})

test("another user's resume never reaches storage", async () => {
  const { resumes, Resume } = harness()
  assert.equal(await resumes.getResumePhoto('user-2', ID), null)
  assert.equal(await resumes.setResumePhoto('user-2', ID, JPEG), null)
  assert.equal(await resumes.setResumePhoto('user-2', ID, null), null)
  assert.equal(await resumes.duplicateResume('user-2', ID), null)
  assert.equal(await resumes.deleteResume('user-2', ID), false)
  assert.equal(
    ops(Resume).some((op) => op.endsWith('Photo')),
    false
  )
  assertOwned(Resume.calls, 'user-2')
})

test('each upload deletes only the file its own update replaced', async () => {
  const { resumes, Resume, photos } = harness()
  Resume.queue('exists', { _id: ID })
  Resume.queue('exists', { _id: ID })
  // The second update sees what the first one stored.
  Resume.queue('findOneAndUpdate', { _id: ID })
  Resume.queue('findOneAndUpdate', { _id: ID, photoId: 'photo-1' })
  const [, second] = await Promise.all([
    resumes.setResumePhoto('user-1', ID, JPEG),
    resumes.setResumePhoto('user-1', ID, JPEG)
  ])
  assert.equal(second.photoId, 'photo-2')
  assert.deepEqual([...photos.files.keys()], ['user-1/photo-2'])
})

test('a failed upload leaves the resume unchanged', async () => {
  const { resumes, Resume, photos } = harness()
  Resume.queue('exists', { _id: ID })
  photos.savePhoto = async () => {
    throw new Error('store is down')
  }
  await assert.rejects(resumes.setResumePhoto('user-1', ID, JPEG))
  assert.deepEqual(ops(Resume), ['exists'])
})

test('a resume deleted during an upload leaves no file', async () => {
  const { resumes, Resume, photos } = harness()
  Resume.queue('exists', { _id: ID })
  assert.equal(await resumes.setResumePhoto('user-1', ID, JPEG), null)
  assert.equal(photos.files.size, 0)
})

test('a database error keeps the new file, since the write may have happened', async () => {
  const { resumes, Resume, photos } = harness()
  Resume.queue('exists', { _id: ID })
  Resume.findOneAndUpdate = () => ({
    lean: async () => {
      throw new Error('connection lost')
    }
  })
  await assert.rejects(
    resumes.setResumePhoto('user-1', ID, JPEG),
    /connection lost/
  )
  assert.equal(photos.files.size, 1)
  assert.deepEqual(photos.unused, ['photo-1'])
  await assert.rejects(resumes.setResumePhoto('user-1', ID, null))
  assert.deepEqual(photos.unused, ['photo-1'])
})

test('a duplicate that cannot be created logs its copied photo', async () => {
  const { resumes, Resume, photos } = harness()
  photos.files.set('user-1/p1', JPEG)
  Resume.queue('findOne', { title: 'CV', photoId: 'p1' })
  Resume.create = async () => {
    throw new Error('connection lost')
  }
  await assert.rejects(resumes.duplicateResume('user-1', ID), /connection lost/)
  assert.deepEqual(photos.unused, ['photo-1'])
})

test('a duplicate gets its own file, and deleting it keeps the original', async () => {
  const { resumes, Resume, photos } = harness()
  photos.files.set('user-1/p1', JPEG)
  Resume.queue('findOne', { title: 'CV', photoId: 'p1' })
  await resumes.duplicateResume('user-1', ID)
  assert.deepEqual(ops(Resume), ['findOne', 'copyPhoto', 'create'])
  const { photoId } = Resume.calls[2].doc
  assert.notEqual(photoId, 'p1')
  assert.equal(photos.files.size, 2)

  Resume.queue('findOneAndDelete', { _id: 'copy', photoId })
  assert.equal(await resumes.deleteResume('user-1', 'copy'), true)
  assert.deepEqual(ops(Resume).slice(3), ['findOneAndDelete', 'deletePhoto'])
  assert.deepEqual([...photos.files.keys()], ['user-1/p1'])
})

test('a duplicate leaves out a missing photo, and fails if the copy fails', async () => {
  const { resumes, Resume, photos } = harness()
  Resume.queue('findOne', { title: 'CV', photoId: 'gone' })
  await resumes.duplicateResume('user-1', ID)
  assert.equal('photoId' in Resume.calls[2].doc, false)

  photos.copyPhoto = async () => {
    throw new Error('store is down')
  }
  Resume.queue('findOne', { title: 'CV', photoId: 'p1' })
  await assert.rejects(resumes.duplicateResume('user-1', ID))
  assert.equal(ops(Resume).filter((op) => op === 'create').length, 1)
})

test('the resume keeps only the photo ID', () => {
  const { Resume } = load(join(__dirname, '../src/db/models/resume.ts'), {})
  assert.equal(Resume.schema.path('photo'), undefined)
  assert.ok(Resume.schema.path('photoId'))
})

test('a photo that fails late does not drop the newer one', async (t) => {
  const requests = []
  t.mock.method(
    global,
    'fetch',
    (url) =>
      new Promise((resolve, reject) => requests.push({ url, resolve, reject }))
  )
  const { loadPhoto } = load(join(__dirname, '../src/lib/resumePhoto.ts'), {})
  const old = loadPhoto('old')
  const newer = loadPhoto('new')
  requests[0].reject(new Error('Offline'))
  await assert.rejects(old, /Offline/)
  assert.equal(loadPhoto('new'), newer)
  assert.deepEqual(
    requests.map(({ url }) => url),
    ['old', 'new']
  )
  requests[1].resolve(new Response(JPEG))
  assert.equal(await newer, JPEG.toString('base64'))
})
