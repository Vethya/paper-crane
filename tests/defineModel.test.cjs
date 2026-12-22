/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { test } = require('node:test')
const mongoose = require('mongoose')
const { loadSource } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

const { defineModel } = loadSource('src/db/defineModel.ts')

// Defines a model, then defines it again with a field added, as a hot reload does.
function redefine(t, mode) {
  const before = process.env.NODE_ENV
  process.env.NODE_ENV = mode
  t.after(() => {
    if (before === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = before
    mongoose.deleteModel('Probe')
  })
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
