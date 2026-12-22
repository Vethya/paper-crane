const assert = require('node:assert/strict')
const test = require('node:test')
const getTemplateData = require('./loadTemplates.cjs')

const { source, stripIndent } = getTemplateData.loadModule('tags')
const { TEMPLATES } = getTemplateData.loadModule('constants')

test('stripIndent removes the shared indentation and keeps the rest', () => {
  const tex = stripIndent`
    \\begin{center}
      ${'Ada'}

      ${undefined}
    \\end{center}
  `
  assert.equal(tex, '\\begin{center}\n  Ada\n\n  undefined\n\\end{center}')
})

test('source puts each list item on an indented line', () => {
  const tex = source`
    \\begin{itemize}
      ${['one', null, '', 'two', false]}
    \\end{itemize}
  `
  assert.equal(tex, '\\begin{itemize}\n  one\n  \n  two\n\\end{itemize}')
})

test('source splits text at newlines and joins it inline after other text', () => {
  assert.equal(
    source`
    \\header{${'Work\nHistory'}}
      ${'first\nsecond'}
  `,
    '\\header{Work History}\n  first\n  second'
  )
})

test('source leaves out empty values and keeps numbers', () => {
  assert.equal(source`a${null}${undefined}${true}${NaN}${0}b`, 'a0b')
})

test('lines that hold only whitespace do not set the shared indentation', () => {
  assert.equal(
    stripIndent`
      a
  ${' '}
        b
  `,
    'a\n   \n  b'
  )
})

// Every text field of a resume holds `text`.
function filledResume(selectedTemplate, text) {
  const dates = { startDate: text, endDate: text }
  return {
    selectedTemplate,
    sections: [],
    headings: {
      education: text,
      work: text,
      skills: text,
      projects: text,
      awards: text
    },
    basics: {
      name: text,
      email: text,
      phone: text,
      website: text,
      location: { address: text }
    },
    work: [
      {
        company: text,
        position: text,
        location: text,
        highlights: [text],
        ...dates
      }
    ],
    education: [
      {
        institution: text,
        area: text,
        studyType: text,
        score: text,
        location: text,
        ...dates
      }
    ],
    skills: [{ name: text, keywords: [text] }],
    projects: [{ name: text, description: text, url: text, keywords: [text] }],
    awards: [{ title: text, date: text, awarder: text, summary: text }]
  }
}

// Code that takes quadratic time needs several seconds for these. Linear
// code needs a few milliseconds, so the limit leaves room for a slow machine.
const LONG_WHITESPACE = {
  spaces: ' '.repeat(40_000),
  'carriage returns on one line': `x\n${'\r'.repeat(8_000)}\nx`,
  newlines: '\n'.repeat(40_000)
}

for (const [name, text] of Object.entries(LONG_WHITESPACE)) {
  for (const id of TEMPLATES) {
    test(`template ${id} is fast when every field holds many ${name}`, () => {
      const start = performance.now()
      getTemplateData(filledResume(id, text))
      const elapsed = performance.now() - start
      assert.ok(elapsed < 2000, `took ${Math.round(elapsed)} ms`)
    })
  }
}
