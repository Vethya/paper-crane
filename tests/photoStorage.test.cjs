/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { test } = require('node:test')
const { BlobNotFoundError } = require('@vercel/blob')
const { load } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

const JPEG = Buffer.from([0xff, 0xd8, 0xff])
const UUID = '[0-9a-f-]{36}'

// Loads the module with a fake SDK whose calls all go through `answer`.
function storage(env, answer = () => null) {
  const calls = []
  const sdk = { BlobNotFoundError }
  for (const op of ['put', 'get', 'copy', 'del'])
    sdk[op] = async (...args) => {
      calls.push([op, ...args])
      return answer(op)
    }
  const module = load(join(__dirname, '../src/lib/photoStorage.ts'), {
    '@/env': { env },
    '@vercel/blob': sdk
  })
  return { calls, ...module }
}

test('either credential turns photos on', () => {
  assert.equal(storage({}).photosEnabled(), false)
  assert.equal(
    storage({ BLOB_READ_WRITE_TOKEN: '', BLOB_STORE_ID: '' }).photosEnabled(),
    false
  )
  assert.equal(storage({ BLOB_READ_WRITE_TOKEN: 't' }).photosEnabled(), true)
  assert.equal(storage({ BLOB_STORE_ID: 's' }).photosEnabled(), true)
})

test('files are private and named by user and a new ID', async () => {
  const { calls, savePhoto } = storage({ BLOB_READ_WRITE_TOKEN: 'token' })
  const first = await savePhoto('user-1', JPEG)
  const second = await savePhoto('user-1', JPEG)
  assert.notEqual(first, second)
  const [op, key, body, options] = calls[0]
  assert.equal(op, 'put')
  assert.match(key, new RegExp(`^photos/user-1/${UUID}\\.jpg$`))
  assert.equal(key, `photos/user-1/${first}.jpg`)
  assert.equal(body, JPEG)
  assert.equal(options.access, 'private')
  assert.equal(options.contentType, 'image/jpeg')
  assert.equal(options.token, 'token')
  assert.equal(options.allowOverwrite, undefined)
})

test('a store ID alone leaves sign-in to the SDK', async () => {
  const { calls, savePhoto } = storage({ BLOB_STORE_ID: 'store_1' })
  await savePhoto('user-1', JPEG)
  assert.equal(calls[0][3].token, undefined)
})

test('without storage, reads and copies find nothing', async () => {
  const { calls, readPhoto, copyPhoto } = storage({})
  assert.equal(await readPhoto('user-1', 'p1'), null)
  assert.equal(await copyPhoto('user-1', 'p1'), null)
  assert.deepEqual(calls, [])
})

test('a missing file reads as null, and an outage throws', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  const env = { BLOB_READ_WRITE_TOKEN: 'token' }
  assert.equal(await storage(env).readPhoto('user-1', 'p1'), null)
  const down = storage(env, () => {
    throw new Error('store is down')
  })
  await assert.rejects(down.readPhoto('user-1', 'p1'), /store is down/)
  await assert.rejects(down.copyPhoto('user-1', 'p1'), /store is down/)
  const copyId = down.calls[1][2].split('/')[2].replace('.jpg', '')
  assert.ok(log.mock.calls[0].arguments[0].endsWith(copyId))
  const missing = storage(env, () => {
    throw new BlobNotFoundError()
  })
  assert.equal(await missing.copyPhoto('user-1', 'p1'), null)
  assert.equal(log.mock.callCount(), 1)
})

// A file whose download sends its first bytes, then does what `then` says.
const download = (then) => () => ({
  stream: new ReadableStream({
    start(controller) {
      controller.enqueue(JPEG)
      then(controller)
    }
  })
})

test('a photo is returned only after the whole file arrived', async () => {
  const env = { BLOB_READ_WRITE_TOKEN: 'token' }
  const whole = storage(
    env,
    download((body) => body.close())
  )
  assert.deepEqual(Buffer.from(await whole.readPhoto('user-1', 'p1')), JPEG)
  const cut = storage(
    env,
    download((body) => body.error(new Error('connection cut')))
  )
  await assert.rejects(cut.readPhoto('user-1', 'p1'), /connection cut/)
})

test('a copy gets its own name', async () => {
  const { calls, copyPhoto } = storage({ BLOB_READ_WRITE_TOKEN: 'token' })
  const copyId = await copyPhoto('user-1', 'p1')
  assert.deepEqual(calls[0].slice(0, 3), [
    'copy',
    'photos/user-1/p1.jpg',
    `photos/user-1/${copyId}.jpg`
  ])
  assert.notEqual(copyId, 'p1')
})

test('a failed delete is logged and does not throw', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  const { deletePhoto } = storage({ BLOB_READ_WRITE_TOKEN: 'token' }, () => {
    throw new Error('store is down')
  })
  await deletePhoto('user-1', 'p1')
  assert.equal(log.mock.callCount(), 1)
  assert.match(log.mock.calls[0].arguments[0], /p1/)
})

// Stands for the SDK, which keeps retrying through an outage.
function outage(t, answer = () => new Promise(() => {})) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  return storage({ BLOB_READ_WRITE_TOKEN: 'token' }, answer)
}

test('an upload in an outage fails after five seconds', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  const { calls, savePhoto } = outage(t)
  let settled = false
  const upload = savePhoto('user-1', JPEG).finally(() => (settled = true))
  const failed = assert.rejects(upload, /did not answer in time/)
  const [, key, , { abortSignal }] = calls[0]
  t.mock.timers.tick(4_999)
  await new Promise(setImmediate)
  assert.equal(settled, false)
  assert.equal(abortSignal.aborted, false)
  t.mock.timers.tick(1)
  await failed
  assert.equal(abortSignal.aborted, true)
  // The store may still finish saving it, so the log names the file.
  const photoId = key.split('/')[2].replace('.jpg', '')
  assert.ok(log.mock.calls[0].arguments[0].endsWith(photoId))
})

test('a delete in an outage stops waiting after five seconds', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  const { calls, deletePhoto } = outage(t)
  const removal = deletePhoto('user-1', 'p1')
  t.mock.timers.tick(5_000)
  await removal
  assert.equal(calls[0][2].abortSignal.aborted, true)
  assert.equal(log.mock.callCount(), 1)
})

test('a download that stalls halfway fails after five seconds', async (t) => {
  const { calls, readPhoto } = outage(
    t,
    download(() => {})
  )
  const failed = assert.rejects(
    readPhoto('user-1', 'p1'),
    /did not answer in time/
  )
  // Let the headers and the first bytes arrive before the time runs out.
  await new Promise(setImmediate)
  t.mock.timers.tick(5_000)
  await failed
  assert.equal(calls[0][2].abortSignal.aborted, true)
})
