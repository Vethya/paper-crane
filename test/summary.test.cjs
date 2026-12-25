const assert = require('node:assert/strict')
const test = require('node:test')
const getTemplateData = require('./loadTemplates.cjs')
const { TEMPLATES } = getTemplateData.loadModule('constants')

const texDoc = (selectedTemplate, basics) =>
  getTemplateData({
    basics,
    headings: {},
    sections: ['profile', 'work'],
    work: [{ company: 'Acme', highlights: [] }],
    selectedTemplate
  }).texDoc

for (const template of TEMPLATES) {
  test(`template ${template} prints the summary once, as one escaped paragraph`, () => {
    const doc = texDoc(template, {
      name: 'Ada Demo',
      summary: '  Cut costs by **50%**.\n\nLeads R&D. '
    })
    const parts = doc.split('Cut costs by \\textbf{50\\%}. Leads R\\&D.')
    assert.equal(parts.length, 2)
    assert.ok(parts[0].includes('\\begin{document}'))
    assert.ok(parts[1].includes('Acme'))
  })

  test(`template ${template} prints a summary without a name`, () => {
    assert.match(
      texDoc(template, { summary: 'Only a summary' }),
      /Only a summary/
    )
  })

  test(`template ${template} is unchanged by an empty summary`, () => {
    const basics = { name: 'Ada Demo', email: 'ada@example.com' }
    const without = texDoc(template, basics)
    assert.equal(texDoc(template, { ...basics, summary: ' \n ' }), without)
    assert.equal(texDoc(template, { ...basics, summary: null }), without)
  })
}

test('a long run of spaces in a summary does not stall', () => {
  const start = performance.now()
  texDoc(1, { summary: `a${' '.repeat(100000)}b` })
  assert.ok(performance.now() - start < 1000)
})
