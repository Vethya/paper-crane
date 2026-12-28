/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { test } = require('node:test')
const { loadSource } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

const { resumePreview } = loadSource('src/lib/resumePreview.ts')
const { TEMPLATES } = loadSource('src/lib/templates/constants.ts')
const { THUMBNAIL_STYLES } = loadSource(
  'src/components/resumes/thumbnailStyles.ts'
)

test('every template has a card preview style', () => {
  assert.deepEqual(Object.keys(THUMBNAIL_STYLES), TEMPLATES.map(String))
})

test('preview keeps the template, and unknown ones become template 1', () => {
  for (const id of TEMPLATES)
    assert.equal(resumePreview({ selectedTemplate: id }).template, id)
  for (const selectedTemplate of [undefined, null, 0, 99, 2.5, '3'])
    assert.equal(resumePreview({ selectedTemplate }).template, 1)
})

test('empty content has no name, contact, or sections', () => {
  for (const content of [
    undefined,
    null,
    {},
    { basics: { name: '  ', email: '' }, work: null, skills: 'nope' },
    { projects: [{ name: ' ' }, null], skills: [{ keywords: null }, null] }
  ]) {
    assert.deepEqual(resumePreview(content), { template: 1, sections: [] })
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
    { template: 1, name: 'Ada', contact: 'ada@ex.com · London', sections: [] }
  )
  assert.deepEqual(
    resumePreview({ basics: { location: { address: 'Seattle' } } }),
    { template: 1, contact: 'Seattle', sections: [] }
  )
})

test('sections show project names and skill keywords, not jobs', () => {
  assert.deepEqual(
    resumePreview({
      headings: { projects: ' Side Projects ', skills: '   ' },
      projects: [{ name: ' Engine ' }, { name: '' }, { name: 'Notes' }],
      skills: [{ keywords: ['Math', ' Logic '] }, { keywords: ['Go, SQL'] }],
      work: [{ position: 'Analyst' }]
    }).sections,
    [
      { id: 'projects', heading: 'Side Projects', text: 'Engine · Notes' },
      { id: 'skills', heading: 'Skills', text: 'Math, Logic, Go, SQL' }
    ]
  )
})

test('job titles stand in when there are no projects', () => {
  assert.deepEqual(
    resumePreview({
      projects: [],
      work: [{ position: 'Analyst', company: 'Babbage' }, { company: 'Royal' }]
    }).sections,
    [{ id: 'work', heading: 'Work Experience', text: 'Analyst · Royal' }]
  )
})

test('long text is cut', () => {
  const [skills] = resumePreview({
    skills: [{ keywords: ['x'.repeat(500)] }]
  }).sections
  assert.equal(skills.text.length, 160)
})
