/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { afterEach, test } = require('node:test')
const { load } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

// One shared copy, so a test can clear the photo the request uses.
const photos = load(join(__dirname, '../src/lib/resumePhoto.ts'), {})
const { requestSourceZip } = load(
  join(__dirname, '../src/lib/sourceZipRequest.ts'),
  { './resumePhoto': photos }
)
const PHOTO = '/api/resumes/1/photo?v=2'
const resume = { basics: { name: 'Ada' }, selectedTemplate: 10 }
const original = global.fetch
afterEach(() => {
  global.fetch = original
  photos.forgetPhoto()
})

// Records the body sent to the ZIP route.
function serve(photo, zipStatus = 200) {
  const sent = { bodies: [], photos: 0 }
  global.fetch = async (url, init) => {
    if (url === PHOTO) {
      sent.photos++
      return photo()
    }
    assert.equal(url, '/api/generate-source')
    sent.bodies.push(JSON.parse(init.body))
    return new Response('zip', { status: zipStatus })
  }
  return sent
}

test('an imported image stays out of the ZIP request', async () => {
  const sent = serve()
  const image = `data:image/png;base64,${'A'.repeat(2_000_000)}`
  const basics = { ...resume.basics, image }
  await requestSourceZip({ ...resume, basics }, null)
  assert.deepEqual(sent.bodies, [resume])
  // A resume without a profile keeps none.
  await requestSourceZip({ ...resume, basics: undefined }, null)
  assert.deepEqual(sent.bodies[1], { selectedTemplate: 10 })
})

test('the ZIP request carries the photo as base64', async () => {
  const sent = serve(() => new Response(Buffer.from([0xff, 0xd8, 0xff, 1])))
  const { zip, missingPhoto } = await requestSourceZip(resume, PHOTO)
  assert.equal(sent.bodies[0].photo, '/9j/AQ==')
  assert.equal(missingPhoto, false)
  assert.equal(await zip.text(), 'zip')
})

test('a photo that fails is left out of the ZIP, and tried each time', async () => {
  const sent = serve(() => new Response(null, { status: 404 }))
  for (let attempt = 1; attempt <= 2; attempt++) {
    const { missingPhoto } = await requestSourceZip(resume, PHOTO)
    assert.equal(missingPhoto, true)
    assert.equal('photo' in sent.bodies[attempt - 1], false)
    assert.equal(sent.photos, attempt)
  }
})

test('a template without a photo does not load it', async () => {
  const sent = serve()
  const values = { ...resume, selectedTemplate: 1 }
  const { missingPhoto } = await requestSourceZip(values, PHOTO)
  assert.equal(missingPhoto, false)
  assert.equal(sent.photos, 0)
})

test('a failed ZIP is still an error', async () => {
  serve(undefined, 500)
  await assert.rejects(requestSourceZip(resume, null), /generation failed/)
})
