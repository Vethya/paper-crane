/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { readdirSync } = require('node:fs')
const { join } = require('node:path')
const { test } = require('node:test')
const mongoose = require('mongoose')
const { loadSource } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

const { defineModel } = loadSource('src/db/defineModel.ts')

// Sets NODE_ENV for one test, and forgets the models it registers.
function inMode(t, mode) {
  const before = process.env.NODE_ENV
  process.env.NODE_ENV = mode
  t.after(() => {
    if (before === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = before
    mongoose.deleteModel(/./)
  })
}

// Defines a model, then defines it again with a field added, as a hot reload does.
function redefine(t, mode) {
  inMode(t, mode)
  const first = defineModel('Probe', new mongoose.Schema({ name: String }))
  const second = defineModel(
    'Probe',
    new mongoose.Schema({ name: String, summary: String })
  )
  return { first, second }
}

test('development picks up a schema change without a restart', (t) => {
  const { second } = redefine(t, 'development')
  assert.equal(new second({ summary: 'hello' }).get('summary'), 'hello')
  assert.equal(mongoose.models.Probe, second)
})

test('production reuses the registered model', (t) => {
  const { first, second } = redefine(t, 'production')
  assert.equal(second, first)
})

const modelFiles = readdirSync(join(__dirname, '../src/db/models')).filter(
  (file) => file !== 'index.ts'
)

function loadModel(file) {
  const exported = Object.values(loadSource(`src/db/models/${file}`))
  return exported.find((value) => value.modelName)
}

test('finds the model files', () => {
  assert.ok(modelFiles.length >= 4, `found ${modelFiles.length} models`)
})

for (const file of modelFiles) {
  test(`${file}: a reload in development replaces an older schema`, (t) => {
    inMode(t, 'development')
    const { modelName, schema } = loadModel(file)
    // Stands for the file before an edit: it lacks every current field.
    const older = new mongoose.Schema({ removed: String })
    mongoose.model(modelName, older, undefined, { overwriteModels: true })

    const reloaded = loadModel(file)
    assert.deepEqual(
      Object.keys(reloaded.schema.paths),
      Object.keys(schema.paths)
    )
    assert.equal(mongoose.models[modelName], reloaded)
  })
}
