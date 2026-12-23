const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const getTemplateData = require('./loadTemplates.cjs')

const publicDir = path.resolve(__dirname, '../public')
const STYLED = [10, 11, 12, 13, 14]
const ALL_SECTIONS = [
  'profile',
  'education',
  'work',
  'skills',
  'projects',
  'awards'
]

// Demo data only: no real person's details
const resume = {
  basics: {
    name: 'Dara & Sons',
    email: 'dara_demo@example.com',
    phone: '+855 12 345 678',
    location: { address: 'Phnom Penh, Cambodia' },
    website: 'https://www.example.com/dara_demo'
  },
  work: [
    {
      position: 'Engineer',
      company: 'R&D Co.',
      startDate: 'Jan 2022',
      highlights: ['Cut costs by **50%**', '']
    }
  ],
  education: [{ institution: 'Riverbend University', score: 'GPA 3.8/4.0' }],
  skills: [{ name: 'Languages', keywords: ['C#', 'TypeScript'] }],
  headings: { work: 'Work #1' },
  sections: ALL_SECTIONS
}

for (const selectedTemplate of STYLED) {
  test(`template ${selectedTemplate} compiles with XeLaTeX and bundled files`, () => {
    const { opts } = getTemplateData({ ...resume, selectedTemplate })
    assert.equal(opts.cmd, 'xelatex')
    for (const font of opts.fonts) {
      assert.ok(fs.existsSync(path.join(publicDir, font)), `${font} is missing`)
    }
    for (const name of opts.packages) {
      assert.ok(
        fs.existsSync(path.join(publicDir, 'latex-packages/api/fetch', name)),
        `${name} is not bundled`
      )
    }
  })

  test(`template ${selectedTemplate} escapes text and skips empty sections`, () => {
    const { texDoc } = getTemplateData({ ...resume, selectedTemplate })
    assert.match(texDoc, /Dara \\& Sons/)
    assert.match(texDoc, /R\\&D Co\./)
    assert.match(texDoc, /C\\#/)
    assert.match(texDoc, /\\textbf\{50\\%\}/)
    assert.match(texDoc, /Work \\#1/)
    assert.match(texDoc, /dara\\_demo@example\.com/)
    assert.match(texDoc, /\\href\{https:\/\/www\.example\.com\/dara_demo\}/)
    assert.doesNotMatch(texDoc, /\{Projects\}|\{Awards\}/)
    assert.doesNotMatch(texDoc, /\\item\s*\n/)
  })

  test(`template ${selectedTemplate} follows the user's section order`, () => {
    const { texDoc } = getTemplateData({
      ...resume,
      selectedTemplate,
      projects: [{ name: 'Best Demo Project' }],
      sections: ['profile', 'projects', 'work']
    })
    assert.ok(texDoc.indexOf('Best Demo Project') < texDoc.indexOf('Engineer'))
  })
}

test('template 12 moves the keywords along when a skill label is wide', () => {
  const { texDoc } = getTemplateData({ ...resume, selectedTemplate: 12 })
  assert.match(
    texDoc,
    /\\ifdim\\wd0>80bp \{\\semibold #1\}\\hspace\{8bp\}\\else/
  )
})

test('template 10 underlines the text inside a link, so both can wrap', () => {
  const { texDoc } = getTemplateData({
    ...resume,
    basics: { website: 'https://ann-lee.github.io/work' },
    projects: [{ name: 'Demo', url: 'https://example.com' }],
    selectedTemplate: 10
  })
  assert.ok(
    texDoc.includes(
      String.raw`{\ul{ann-\urlbreak lee.\urlbreak github.\urlbreak io/\urlbreak work}}`
    )
  )
  assert.ok(texDoc.includes(String.raw`\href{https://example.com}{\ul{Demo}}`))
  assert.match(texDoc, /\\ifdim\\wd0>\\linewidth/)
})

for (const selectedTemplate of STYLED) {
  test(`template ${selectedTemplate} prints a leading [ in a bullet`, () => {
    const { texDoc } = getTemplateData({
      ...resume,
      work: [{ company: 'Acme', highlights: ['[Lead] Built it', '[Open'] }],
      projects: [{ description: '[WIP] Demo' }],
      awards: [{ summary: '[2020] Demo' }],
      selectedTemplate
    })
    assert.match(texDoc, /\[Lead\] Built it/)
    assert.doesNotMatch(texDoc, /\\item\s*\[/)
  })
}

test('a website with a port gets https://, and a scheme is kept', () => {
  const { link } = getTemplateData.loadModule('styled')
  assert.match(
    link('example.com:8080/x'),
    /^\\href\{https:\/\/example\.com:8080\/x\}/
  )
  assert.match(link('example.com'), /^\\href\{https:\/\/example\.com\}/)
  for (const url of ['http://a.example', 'mailto:a@b.example', 'tel:5550100']) {
    assert.ok(link(url).startsWith(`\\href{${url}}`))
  }
})

test('template 14 wraps a skill tag or address wider than its column', () => {
  const { texDoc } = getTemplateData({
    ...resume,
    projects: [{ name: 'Demo', url: 'https://example.com/a' }],
    selectedTemplate: 14
  })
  assert.match(texDoc, /\\tagbox\{\\parbox\[t\]/)
  assert.ok(
    texDoc.includes(String.raw`{\fiturl{example.\urlbreak com/\urlbreak a}}`)
  )
})

test('a long run of slashes in a website does not stall', () => {
  const { displayUrl } = getTemplateData.loadModule('styled')
  assert.equal(displayUrl('https://www.a///'), 'a')
  const start = performance.now()
  displayUrl(`a${'/'.repeat(100000)}b`)
  assert.ok(performance.now() - start < 1000)
})
