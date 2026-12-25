/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { describe, test } = require('node:test')
const ts = require('typescript')
/* eslint-enable @typescript-eslint/no-require-imports */

const src = join(__dirname, '../src')

function load(file, stubs) {
  const { outputText } = ts.transpileModule(
    readFileSync(join(src, file), 'utf8'),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022
      }
    }
  )
  const module = { exports: {} }
  new Function('module', 'exports', 'require', outputText)(
    module,
    module.exports,
    (name) => {
      assert.ok(name in stubs, `unexpected import: ${name}`)
      return stubs[name]
    }
  )
  return module.exports
}

/** An in-memory stand-in for Better Auth's database adapter. */
function database(rows) {
  const deleted = []
  const matches = (row, where) =>
    where.every(({ field, value }) => row[field] === value)
  return {
    rows,
    deleted,
    adapter: {
      findOne: async ({ model, where }) =>
        rows.find((row) => row.model === model && matches(row, where)) ?? null,
      deleteMany: async ({ model, where }) => {
        deleted.push(model)
        for (let i = rows.length - 1; i >= 0; i--)
          if (rows[i].model === model && matches(rows[i], where))
            rows.splice(i, 1)
      }
    }
  }
}

const models = ['oauthConsent', 'oauthRefreshToken', 'oauthAccessToken']
const grant = (userId, clientId) =>
  models.map((model) => ({ model, userId, clientId }))

function service(rows) {
  const db = database(rows)
  const auth = { $context: Promise.resolve({ adapter: db.adapter }) }
  return {
    ...load('lib/services/connectedApps.ts', { '@/lib/auth': { auth } }),
    db
  }
}

describe('connected apps', () => {
  test('a removal deletes the consent and every token, consent first', async () => {
    const { removeApp, isAppAllowed, db } = service(grant('me', 'claude'))
    assert.equal(await isAppAllowed('me', 'claude'), true)
    await removeApp('me', 'claude')
    assert.equal(await isAppAllowed('me', 'claude'), false)
    assert.deepEqual(db.rows, [])
    assert.deepEqual(db.deleted, models)
  })

  test('a removal keeps other users and other apps', async () => {
    const kept = [...grant('someone', 'claude'), ...grant('me', 'other')]
    const { removeApp, db } = service([...grant('me', 'claude'), ...kept])
    await removeApp('me', 'claude')
    assert.deepEqual(db.rows, kept)
  })
})

describe('MCP requests', () => {
  async function send(allowed) {
    const asked = []
    const { handleMcpRequest } = load('lib/mcp/handler.ts', {
      '@modelcontextprotocol/server': {
        createMcpHandler: () => ({ fetch: async () => new Response('tools') })
      },
      '@better-auth/mcp': {
        requireMcpAuth: (_auth, handler) => (request) =>
          handler(request, { sub: 'me', azp: 'claude', scope: 'resumes:read' })
      },
      '@/lib/auth': { auth: {} },
      '@/env': { env: { BETTER_AUTH_URL: 'https://app.test' } },
      '@/lib/mcpAuth': load('lib/mcpAuth.ts', {}),
      '@/lib/services/connectedApps': {
        isAppAllowed: async (...args) => {
          asked.push(args)
          return allowed
        }
      },
      './server': { createPaperCraneServer: () => {} }
    })
    const response = await handleMcpRequest(
      new Request('https://app.test/api/mcp', { method: 'POST' })
    )
    assert.deepEqual(asked, [['me', 'claude']])
    return response
  }

  test('an allowed app reaches the tools', async () => {
    assert.equal(await (await send(true)).text(), 'tools')
  })

  test('a removed app gets a 401 while its token is still valid', async () => {
    const response = await send(false)
    assert.equal(response.status, 401)
    assert.match(response.headers.get('www-authenticate'), /resource_metadata=/)
  })
})

describe('DELETE /api/connected-apps', () => {
  function route(session) {
    const removed = []
    const { DELETE } = load('app/api/connected-apps/route.ts', {
      'next/server': {
        NextResponse: class extends Response {}
      },
      '@/lib/auth': { auth: { api: { getSession: async () => session } } },
      '@/lib/apiValidation': {
        parseBody: async (request) => ({ data: await request.json() })
      },
      '@/lib/apiSchemas': {},
      '@/lib/services/connectedApps': {
        removeApp: async (...args) => removed.push(args)
      }
    })
    const request = new Request('https://app.test/api/connected-apps', {
      method: 'DELETE',
      body: JSON.stringify({ clientId: 'claude', userId: 'someone' })
    })
    return { send: () => DELETE(request), removed }
  }

  test('removes the app only for the signed-in user', async () => {
    const { send, removed } = route({ user: { id: 'me' } })
    assert.equal((await send()).status, 204)
    assert.deepEqual(removed, [['me', 'claude']])
  })

  test('refuses a signed-out request', async () => {
    const { send, removed } = route(null)
    assert.equal((await send()).status, 401)
    assert.deepEqual(removed, [])
  })
})
