/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { test } = require('node:test')
const vm = require('node:vm')
const ts = require('typescript')
/* eslint-enable @typescript-eslint/no-require-imports */

const { outputText } = ts.transpileModule(
  readFileSync(
    join(__dirname, '../src/components/theme/themeScript.ts'),
    'utf8'
  ),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } }
)
const themeModule = {}
vm.runInNewContext(outputText, { exports: themeModule })

function firstTheme({ path, device, saved, storage }) {
  let dark
  const style = {}
  vm.runInNewContext(themeModule.themeScript, {
    location: { pathname: path },
    localStorage: storage ?? { getItem: () => saved ?? null },
    matchMedia: () => ({ matches: device === 'dark' }),
    document: {
      documentElement: {
        classList: { toggle: (_, on) => (dark = on) },
        style
      }
    }
  })
  assert.equal(style.colorScheme, dark ? 'dark' : 'light')
  return style.colorScheme
}

test('the landing page follows the device, whatever is saved', () => {
  for (const device of ['light', 'dark'])
    for (const saved of [null, 'light', 'dark'])
      assert.equal(firstTheme({ path: '/', device, saved }), device)
})

test('the app uses the saved theme', () => {
  for (const device of ['light', 'dark'])
    for (const saved of ['light', 'dark'])
      assert.equal(firstTheme({ path: '/generator', device, saved }), saved)
})

test('the app follows the device until a theme is saved', () => {
  for (const device of ['light', 'dark'])
    assert.equal(firstTheme({ path: '/generator', device }), device)
})

test('the app follows the device when storage is blocked', () => {
  const storage = {
    getItem: () => {
      throw new Error('blocked')
    }
  }
  assert.equal(
    firstTheme({ path: '/generator', device: 'light', storage }),
    'light'
  )
})
