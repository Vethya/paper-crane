/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { test } = require('node:test')
const ts = require('typescript')
/* eslint-enable @typescript-eslint/no-require-imports */

function load(filename) {
  const module = { exports: {} }
  const javascript = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022
    }
  }).outputText
  new Function('module', 'exports', javascript)(module, module.exports)
  return module.exports
}

const { mcpResourceUrl, describeScopes } = load(
  join(__dirname, '../src/lib/mcpAuth.ts')
)

test('the MCP resource is /api/mcp on the app origin', () => {
  assert.equal(
    mcpResourceUrl('http://localhost:3026'),
    'http://localhost:3026/api/mcp'
  )
  assert.equal(
    mcpResourceUrl('https://papercrane.vethya.com/'),
    'https://papercrane.vethya.com/api/mcp'
  )
})

test('consent lists a description per requested scope', () => {
  assert.deepEqual(describeScopes('resumes:read resumes:write'), [
    'Read your resumes, components and tags',
    'Create, edit and delete your resumes, components and tags'
  ])
  assert.deepEqual(describeScopes('unknown'), ['unknown'])
  assert.deepEqual(describeScopes(null), [])
})

test('consent shows the host of URL client IDs and redirects only', () => {
  const { urlHost } = load(join(__dirname, '../src/lib/mcpAuth.ts'))
  assert.equal(
    urlHost('https://claude.ai/oauth/mcp-oauth-client-metadata'),
    'claude.ai'
  )
  assert.equal(urlHost('http://127.0.0.1:8976/callback'), '127.0.0.1:8976')
  assert.equal(urlHost('MDsbGLvTnGteLyImsQGwIrVlYQNDfdwZ'), null)
  assert.equal(urlHost(null), null)
})
