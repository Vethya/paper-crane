/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { test } = require('node:test')
const ts = require('typescript')
const getTemplateData = require('../test/loadTemplates.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

// loadModule targets ES2022. A default transpile turns for-of into array
// indexing, and matchAll's iterator has no length, so boldify would no-op.
const { boldify, esc } = getTemplateData.loadModule('escape')

const { toggleBold } = (() => {
  const source = ts.transpileModule(
    readFileSync(join(__dirname, '../src/lib/toggleBold.ts'), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } }
  ).outputText
  const loaded = { exports: {} }
  new Function('module', 'exports', source)(loaded, loaded.exports)
  return loaded.exports
})()

test('boldify wraps one pair', () => {
  assert.equal(boldify('Use **React** here'), 'Use \\textbf{React} here')
})

test('boldify wraps every pair on the line', () => {
  assert.equal(
    boldify('**React** and **Node**'),
    '\\textbf{React} and \\textbf{Node}'
  )
})

test('boldify leaves unmatched markers', () => {
  assert.equal(boldify('**open'), '**open')
  assert.equal(boldify('close**'), 'close**')
  assert.equal(boldify('**a*b'), '**a*b')
})

test('boldify leaves an empty pair', () => {
  assert.equal(boldify('****'), '****')
  assert.equal(boldify('before **** after'), 'before **** after')
})

test('boldify does not convert a pair that spans a newline', () => {
  assert.equal(boldify('**a\nb**'), '**a\nb**')
  assert.equal(boldify('**ok** then **a\nb**'), '\\textbf{ok} then **a\nb**')
})

test('boldify runs after esc so commands are not escaped', () => {
  assert.equal(boldify(esc('**a_b**')), '\\textbf{a\\_b}')
})

test('template output bolds only highlights, descriptions, and summaries', () => {
  const { texDoc, opts } = getTemplateData({
    headings: { work: '**Work**' },
    sections: ['profile', 'work', 'skills', 'projects', 'awards'],
    selectedTemplate: 1,
    basics: { name: '**Ada**' },
    work: [
      {
        company: '**Acme**',
        highlights: ['Shipped **React**', '**a_b**', 'plain_text']
      }
    ],
    skills: [{ name: 'Languages', keywords: ['**TypeScript**'] }],
    projects: [
      { name: '**Piper**', description: 'A **fast** chat' },
      { name: 'Bare' }
    ],
    awards: [{ title: '**Hack**', summary: 'Won **1st**' }]
  })

  assert.deepEqual(Object.keys(opts).sort(), ['cmd'])
  assert.equal(opts.cmd, 'pdflatex')
  assert.equal(typeof texDoc, 'string')

  assert.match(texDoc, /\{\\Huge \\scshape \{\*\*Ada\*\*\}\}/)
  assert.match(texDoc, /\\header\{\*\*Work\*\*\}/)
  assert.match(texDoc, /\\textbf\{\*\*Acme\*\*\}/)
  assert.match(texDoc, /Languages: \*\*TypeScript\*\*\\par/)
  assert.match(texDoc, /\{\\textbf\{\*\*Piper\*\*\}\}/)
  assert.match(texDoc, /\\textbf\{\*\*Hack\*\*\}/)

  assert.match(texDoc, /\\item \{\} Shipped \\textbf\{React\}/)
  assert.match(texDoc, /\\item \{\} \\textbf\{a\\_b\}/)
  assert.match(texDoc, /\\item \{\} plain\\_text/)
  assert.match(texDoc, /A \\textbf\{fast\} chat/)
  assert.match(texDoc, /Won \\textbf\{1st\}/)
  // No description was stored, so Bare is followed by the section gap.
  assert.match(texDoc, /\{\\textbf\{Bare\}\}\\\\\s*\\vspace\*\{2mm\}/)

  assert.doesNotMatch(texDoc, /\\textbf\{Ada\}/)
  assert.doesNotMatch(texDoc, /\\textbf\{Work\}/)
  assert.doesNotMatch(texDoc, /\\textbf\{Acme\}/)
  assert.doesNotMatch(texDoc, /\\textbf\{TypeScript\}/)
  assert.doesNotMatch(texDoc, /\\textbf\{Piper\}/)
  assert.doesNotMatch(texDoc, /\\textbf\{Hack\}/)
  assert.doesNotMatch(texDoc, /\*\*React\*\*/)
  assert.doesNotMatch(texDoc, /\*\*fast\*\*/)
  assert.doesNotMatch(texDoc, /\*\*1st\*\*/)
  assert.doesNotMatch(texDoc, /plain_text/)
})

test('toggleBold wraps a selection and selects the inner text', () => {
  assert.deepEqual(toggleBold('hello', 1, 4), {
    value: 'h**ell**o',
    selectionStart: 3,
    selectionEnd: 6
  })
})

test('toggleBold removes markers that are part of the selection', () => {
  assert.deepEqual(toggleBold('h**ell**o', 1, 8), {
    value: 'hello',
    selectionStart: 1,
    selectionEnd: 4
  })
})

test('toggleBold removes markers sitting just outside the selection', () => {
  assert.deepEqual(toggleBold('h**ell**o', 3, 6), {
    value: 'hello',
    selectionStart: 1,
    selectionEnd: 4
  })
})

test('toggleBold inserts an empty pair around the caret', () => {
  assert.deepEqual(toggleBold('hello', 2, 2), {
    value: 'he****llo',
    selectionStart: 4,
    selectionEnd: 4
  })
})

test('templates 4 and 6 give their body font a bold face', () => {
  const values = {
    sections: ['work'],
    basics: { name: 'Ada' },
    work: [{ company: 'Acme', highlights: ['A **bold** word'] }]
  }
  const expected = {
    4: 'BoldFont=Raleway-Medium]{Raleway-ExtraLight}',
    6: 'BoldFont=CrimsonText-Bold, BoldItalicFont=CrimsonText-BoldItalic]{CrimsonText-Regular}'
  }
  for (const [template, font] of Object.entries(expected)) {
    const { texDoc, opts } = getTemplateData({
      ...values,
      selectedTemplate: Number(template)
    })
    assert.ok(texDoc.includes(font), `template ${template} sets ${font}`)
    assert.ok(texDoc.includes('\\textbf{bold}'))
    const boldFile = font.match(/BoldFont=([\w-]+)/)[1]
    assert.ok(
      opts.fonts.some((path) => path.includes(boldFile)),
      `template ${template} ships ${boldFile}`
    )
  }
})
