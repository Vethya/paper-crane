/* eslint-disable @typescript-eslint/no-require-imports -- This test runs as CommonJS. */
const assert = require('node:assert/strict')
const { execFileSync, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { createRequire } = require('node:module')
const { test } = require('node:test')
const ts = require('typescript')
/* eslint-enable @typescript-eslint/no-require-imports */

const root = path.resolve(__dirname, '..')
const modules = new Map()

// Loads a TypeScript module and its relative TypeScript imports.
function load(filename) {
  if (modules.has(filename)) return modules.get(filename).exports

  const module = { exports: {} }
  modules.set(filename, module)
  const javascript = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true
    }
  }).outputText
  const nativeRequire = createRequire(filename)
  const localRequire = (specifier) => {
    if (specifier.startsWith('.')) {
      const resolved = path.resolve(path.dirname(filename), specifier)
      const file = [resolved, `${resolved}.ts`, `${resolved}/index.ts`].find(
        (candidate) => candidate.endsWith('.ts') && fs.existsSync(candidate)
      )
      if (file) return load(file)
    }
    return nativeRequire(specifier)
  }
  new Function('require', 'module', 'exports', javascript)(
    localRequire,
    module,
    module.exports
  )
  return module.exports
}

const { buildSourceZip } = load(path.join(root, 'src/lib/sourceZip.ts'))
const { templateAssetEntries } = load(path.join(root, 'src/lib/latexAssets.ts'))
const getTemplateData = load(
  path.join(root, 'src/lib/templates/index.ts')
).default
const { POST } = load(path.join(root, 'src/app/api/generate-source/route.ts'))

const TEMPLATES = [1, 2, 3, 4, 5, 6, 7, 8, 9]

function formData(selectedTemplate) {
  return {
    selectedTemplate,
    sections: ['profile'],
    basics: { name: 'Ada Lovelace', email: 'ada@example.org' }
  }
}

function writeZip(buffer) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'source-zip-'))
  const zipPath = path.join(dir, 'resume.zip')
  fs.writeFileSync(zipPath, buffer)
  return { dir, zipPath }
}

function zipEntries(buffer) {
  const { dir, zipPath } = writeZip(buffer)
  try {
    return execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' })
      .split('\n')
      .filter(Boolean)
      .sort()
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

async function withExtractedZip(buffer, inspect) {
  const { dir, zipPath } = writeZip(buffer)
  try {
    execFileSync('unzip', ['-q', zipPath, '-d', dir])
    await inspect(dir)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

for (const id of TEMPLATES) {
  test(`template ${id} ZIP lays out files like the browser compiler`, async () => {
    const data = formData(id)
    const { opts } = getTemplateData(data)
    const expected = [
      'README.md',
      'resume.tex',
      ...templateAssetEntries(opts).map(([name]) => name)
    ].sort()

    assert.deepEqual(zipEntries(await buildSourceZip(data)), expected)
  })

  test(`template ${id} ZIP preserves the source and asset bytes`, async () => {
    const data = formData(id)
    const { texDoc, opts } = getTemplateData(data)
    await withExtractedZip(await buildSourceZip(data), (dir) => {
      assert.equal(
        fs.readFileSync(path.join(dir, 'resume.tex'), 'utf8'),
        texDoc
      )
      assert.match(
        fs.readFileSync(path.join(dir, 'README.md'), 'utf8'),
        new RegExp(`${opts.cmd} resume\\.tex`)
      )
      for (const [paths, folder] of [
        [opts.inputs ?? [], ''],
        [opts.fonts ?? [], 'fonts']
      ]) {
        for (const asset of paths) {
          assert.deepEqual(
            fs.readFileSync(path.join(dir, folder, path.basename(asset))),
            fs.readFileSync(path.join(root, 'public', asset)),
            asset
          )
        }
      }
    })
  })
}

test('a missing template asset rejects instead of returning a partial ZIP', async () => {
  const publicDir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'missing-zip-assets-')
  )
  try {
    await assert.rejects(buildSourceZip(formData(2), publicDir), {
      code: 'ENOENT'
    })
  } finally {
    fs.rmSync(publicDir, { recursive: true, force: true })
  }
})

test('template 2 ZIP has the class at the root and all 19 fonts', async () => {
  const entries = zipEntries(await buildSourceZip(formData(2)))

  assert.ok(entries.includes('awesome-cv.cls'))
  assert.equal(entries.filter((name) => name.startsWith('fonts/')).length, 19)
  assert.ok(!entries.some((name) => name.startsWith('template2/')))
})

function post(data) {
  return POST(
    new Request('http://localhost/api/generate-source', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data)
    })
  )
}

test('the route returns a ZIP without a session', async () => {
  const response = await post(formData(2))

  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'application/zip')
})

test('the ZIP holds the photo only for templates that print one', async () => {
  const photo = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])
  const post = (template, body) =>
    POST(
      new Request('http://localhost/api/generate-source', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...formData(template), ...body })
      })
    )
  const entries = async (template) => {
    const response = await post(template, { photo: photo.toString('base64') })
    assert.equal(response.status, 200)
    return zipEntries(Buffer.from(await response.arrayBuffer()))
  }
  assert.ok((await entries(10)).includes('photo.jpg'))
  assert.ok(!(await entries(1)).includes('photo.jpg'))
  assert.equal((await post(10, { photo: 'not base64!' })).status, 400)
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47]).toString('base64')
  assert.equal((await post(10, { photo: png })).status, 400)
  // The largest photo fits beside a long resume. Far larger bodies do not.
  const largest = Buffer.concat([photo, Buffer.alloc(299_993)])
  const long = { basics: { summary: 'a'.repeat(200_000) } }
  const full = { ...long, photo: largest.toString('base64') }
  assert.equal((await post(10, full)).status, 200)
  // 350,000 characters, but about a megabyte in bytes.
  const huge = { basics: { summary: 'ខ្មែរ'.repeat(70_000) } }
  assert.equal((await post(10, huge)).status, 413)
})

test('the route rejects a body over 1 MB', async () => {
  const data = formData(1)
  data.basics.name = 'a'.repeat(1_000_000)
  const response = await post(data)

  assert.equal(response.status, 413)
  assert.deepEqual(await response.json(), { error: 'Request is too large' })
})

function hasCommand(cmd) {
  return spawnSync(cmd, ['--version'], { stdio: 'ignore' }).status === 0
}

for (const id of TEMPLATES) {
  const { cmd } = getTemplateData(formData(id)).opts
  test(
    `template ${id} extracted ZIP compiles with ${cmd}`,
    { skip: !hasCommand(cmd) && `${cmd} is not installed` },
    async () => {
      const { dir, zipPath } = writeZip(await buildSourceZip(formData(id)))
      try {
        execFileSync('unzip', ['-q', zipPath, '-d', dir])
        const result = spawnSync(
          cmd,
          ['-interaction=nonstopmode', '-halt-on-error', 'resume.tex'],
          { cwd: dir, encoding: 'utf8' }
        )
        assert.equal(result.status, 0, result.stdout.slice(-2000))
        assert.ok(fs.existsSync(path.join(dir, 'resume.pdf')))
      } finally {
        fs.rmSync(dir, { recursive: true, force: true })
      }
    }
  )
}
