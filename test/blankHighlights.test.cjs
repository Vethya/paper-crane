const assert = require('node:assert/strict')
const test = require('node:test')
const getTemplateData = require('./loadTemplates.cjs')

// LaTeX stops with an error at a list that has no \item.
for (let template = 1; template <= 14; template++) {
  for (const highlights of [[], [''], ['', ' ']]) {
    test(`template ${template} has no empty list for ${JSON.stringify(highlights)}`, () => {
      const { texDoc } = getTemplateData({
        selectedTemplate: template,
        sections: ['profile', 'work'],
        work: [{ company: 'Company', position: 'Engineer', highlights }]
      })
      const body = texDoc.slice(texDoc.indexOf('\\begin{document}'))
      assert.match(body, /Company/)
      const lists = body.match(
        /\\begin\{(itemize|tightemize)\}((?!\\begin)[\s\S])*?\\end/g
      )
      for (const list of lists ?? []) assert.match(list, /\\item(?!sep)/)
    })
  }
}

for (let template = 1; template <= 14; template++) {
  test(`template ${template} leaves out blank keywords`, () => {
    const tex = (blanks) => {
      const keywords = blanks ? ['Git', '', ' ', 'Docker'] : ['Git', 'Docker']
      return getTemplateData({
        selectedTemplate: template,
        sections: ['skills', 'projects'],
        skills: [{ name: 'Tools', keywords }],
        projects: [{ name: 'Project', keywords }]
      }).texDoc
    }
    assert.equal(tex(true), tex(false))
  })
}
