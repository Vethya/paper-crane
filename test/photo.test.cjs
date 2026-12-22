const assert = require('node:assert/strict')
const test = require('node:test')
const getTemplateData = require('./loadTemplates.cjs')
const { TEMPLATES } = getTemplateData.loadModule('constants')
const { supportsPhoto, isJpeg } = getTemplateData.loadModule('photo')

const URL = '/api/resumes/1/photo?v=2'
const resume = {
  basics: { name: 'Ada Demo' },
  headings: {},
  sections: ['profile', 'work'],
  work: [{ company: 'Acme', highlights: [] }]
}

for (const selectedTemplate of TEMPLATES) {
  const values = { ...resume, selectedTemplate }
  const plain = getTemplateData(values)

  if (supportsPhoto(selectedTemplate)) {
    test(`template ${selectedTemplate} prints the photo`, () => {
      const { texDoc, opts } = getTemplateData(values, URL)
      assert.equal(opts.photo, URL)
      assert.deepEqual(
        { ...opts, photo: undefined },
        { ...plain.opts, photo: undefined }
      )
      assert.match(texDoc, /photo\.jpg/)
      assert.notEqual(texDoc, plain.texDoc)
      // The document loads the file by name, never by address.
      assert.doesNotMatch(texDoc, /api\/resumes/)
    })

    test(`template ${selectedTemplate} prints a photo with no profile`, () => {
      const { opts } = getTemplateData({ ...values, basics: undefined }, URL)
      assert.equal(opts.photo, URL)
    })
  } else {
    test(`template ${selectedTemplate} leaves the photo out`, () => {
      assert.deepEqual(getTemplateData(values, URL), plain)
    })
  }

  test(`template ${selectedTemplate} never loads an imported image address`, () => {
    const basics = { ...resume.basics, image: 'https://example.com/track.jpg' }
    assert.deepEqual(getTemplateData({ ...values, basics }), plain)
  })
}

test('isJpeg reads the first bytes', () => {
  assert.equal(isJpeg(Uint8Array.of(0xff, 0xd8, 0xff, 0xe0)), true)
  assert.equal(isJpeg(Uint8Array.of(0x89, 0x50, 0x4e, 0x47)), false)
  assert.equal(isJpeg(new Uint8Array()), false)
})
