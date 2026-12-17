/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { test } = require('node:test')
const { loadSource } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

const { resumePreview } = loadSource('src/lib/resumePreview.ts')

test('empty content has no name, contact, or sections', () => {
  for (const content of [
    undefined,
    null,
    {},
    { basics: { name: '  ', email: '' }, work: null, skills: 'nope' }
  ]) {
    assert.deepEqual(resumePreview(content), { sections: [] })
  }
})

test('preview uses the name, email, and location', () => {
  assert.deepEqual(
    resumePreview({
      basics: {
        name: ' Ada ',
        email: ' ada@ex.com ',
        location: { address: ' London ' }
      }
    }),
    { name: 'Ada', contact: 'ada@ex.com · London', sections: [] }
  )
  assert.deepEqual(
    resumePreview({ basics: { location: { address: 'Seattle' } } }),
    { contact: 'Seattle', sections: [] }
  )
})

test('section labels follow saved order and skip empty sections', () => {
  assert.deepEqual(
    resumePreview({
      basics: { name: 'Ada' },
      sections: ['skills', 'work', 'education', 'profile'],
      headings: { work: ' Experience ', skills: '   ' },
      skills: [{ name: 'Math' }],
      work: [{ highlights: ['built it'] }],
      education: [],
      projects: null
    }),
    { name: 'Ada', sections: ['Skills', 'Experience'] }
  )
})

test('missing section order uses the default order', () => {
  assert.deepEqual(
    resumePreview({ awards: [{}], work: [{}], education: [] }).sections,
    ['Work Experience', 'Awards']
  )
})
