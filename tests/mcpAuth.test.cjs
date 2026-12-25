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

const {
  mcpResourceUrl,
  claudeInstallUrl,
  hasClaudeConsent,
  describeScopes,
  isLiveOAuthLink,
  mcpChallenge,
  protectedResourceMetadata
} = load(join(__dirname, '../src/lib/mcpAuth.ts'))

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
  assert.deepEqual(
    describeScopes('resumes:read resumes:write').map(({ title }) => title),
    ['Read your resumes', 'Create, edit and delete your resumes']
  )
  assert.deepEqual(describeScopes('unknown'), [{ title: 'unknown' }])
  assert.deepEqual(describeScopes(null), [])
})

test('a request without credentials gets the same 401 challenge as requireMcpAuth', async () => {
  const response = mcpChallenge('https://app.test')
  assert.equal(response.status, 401)
  assert.equal(
    response.headers.get('www-authenticate'),
    'Bearer resource_metadata="https://app.test/.well-known/oauth-protected-resource/api/mcp", scope="resumes:read resumes:write"'
  )
  assert.equal(
    response.headers.get('access-control-expose-headers'),
    'WWW-Authenticate'
  )
  assert.deepEqual(await response.json(), {
    jsonrpc: '2.0',
    error: { code: -32000, message: 'missing authorization header' },
    id: null
  })
})

test('the MCP route loads the auth stack only for requests with credentials', () => {
  const source = readFileSync(
    join(__dirname, '../src/app/api/mcp/route.ts'),
    'utf8'
  )
  assert.doesNotMatch(
    source,
    /^import .*(@\/lib\/auth|@better-auth|@modelcontextprotocol)/m
  )
  assert.match(source, /import\('@\/lib\/mcp\/handler'\)/)
})

test('protected resource metadata names the MCP resource and its issuer', async () => {
  const response = protectedResourceMetadata('https://app.test')
  assert.equal(
    response.headers.get('cache-control'),
    'public, s-maxage=3600, stale-while-revalidate=86400'
  )
  assert.deepEqual(await response.json(), {
    resource: 'https://app.test/api/mcp',
    authorization_servers: ['https://app.test/api/auth'],
    bearer_methods_supported: ['header'],
    scopes_supported: ['resumes:read', 'resumes:write']
  })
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

test('the Claude install link carries the name and the MCP address', () => {
  const link = claudeInstallUrl('https://papercrane.vethya.com', 'Paper Crane')
  assert.equal(
    link,
    'https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Paper%20Crane&connectorUrl=https%3A%2F%2Fpapercrane.vethya.com%2Fapi%2Fmcp'
  )
})

test('only the consent for the Claude apps counts as connected', () => {
  const consent = (clientId) => ({ clientId })
  const claude = 'https://claude.ai/oauth/mcp-oauth-client-metadata'
  const others = [
    'https://claude.ai/oauth/claude-code-client-metadata',
    `${claude}/`,
    'https://example.com/oauth/mcp-oauth-client-metadata',
    'MDsbGLvTnGteLyImsQGwIrVlYQNDfdwZ'
  ].map(consent)
  assert.equal(hasClaudeConsent([]), false)
  assert.equal(hasClaudeConsent(others), false)
  assert.equal(hasClaudeConsent([...others, consent(claude)]), true)
})

test('a sign-in link needs a client, a signature and time left', () => {
  const now = 1_000_000
  const link = { clientId: 'https://app.test/client', sig: 'abc', exp: '1001' }
  assert.equal(isLiveOAuthLink(link, now), true)
  assert.equal(isLiveOAuthLink({ ...link, exp: '1000' }, now), false)
  assert.equal(isLiveOAuthLink({ ...link, exp: null }, now), false)
  assert.equal(isLiveOAuthLink({ ...link, exp: 'soon' }, now), false)
  assert.equal(isLiveOAuthLink({ ...link, sig: null }, now), false)
  assert.equal(isLiveOAuthLink({ ...link, clientId: null }, now), false)
})
