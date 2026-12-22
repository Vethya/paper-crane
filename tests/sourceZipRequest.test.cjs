/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { afterEach, test } = require('node:test')
const { load } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

const { requestSourceZip } = load(
  join(__dirname, '../src/lib/sourceZipRequest.ts'),
  {}
)
const PHOTO = '/api/resumes/1/photo?v=2'
const resume = { basics: { name: 'Ada' }, selectedTemplate: 10 }
const original = global.fetch
afterEach(() => {
  global.fetch = original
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
