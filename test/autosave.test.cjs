const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const ts = require('typescript')

const source = fs.readFileSync(
  path.resolve(__dirname, '../src/lib/autoSaver.ts'),
  'utf8'
)
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022
  }
})
const autoSaverModule = { exports: {} }
new Function('module', 'exports', outputText)(
  autoSaverModule,
  autoSaverModule.exports
)
const { createAutoSaver } = autoSaverModule.exports

// Lets awaited promises settle between timer ticks.
const settle = () => new Promise((resolve) => setImmediate(resolve))

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function setup(t, save) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const statuses = []
  const saved = []
  const saver = createAutoSaver({
    save:
      save ??
      ((snapshot) => {
        saved.push(snapshot)
        return Promise.resolve()
      }),
    onStatus: (status) => statuses.push(status)
  })
  saver.update('loaded')
  return { saver, statuses, saved }
}

test('the loaded snapshot is the baseline and is not saved', async (t) => {
  const { saver, saved } = setup(t)
  t.mock.timers.tick(5000)
  await settle()
  assert.deepEqual(saved, [])
  assert.equal(saver.hasUnsavedChanges(), false)
})

test('saves the latest edit once after the debounce', async (t) => {
  const { saver, saved, statuses } = setup(t)
  saver.update('a')
  t.mock.timers.tick(1500)
  saver.update('ab')
  t.mock.timers.tick(1999)
  assert.deepEqual(saved, [])
  assert.equal(statuses.at(-1), 'pending')
  t.mock.timers.tick(1)
  await settle()
  assert.deepEqual(saved, ['ab'])
  assert.equal(statuses.at(-1), 'saved')
})

test('flush saves an edit made just before leaving', async (t) => {
  const { saver, saved } = setup(t)
  saver.update('edited')
  t.mock.timers.tick(500)
  await saver.flush()
  assert.deepEqual(saved, ['edited'])
  t.mock.timers.tick(5000)
  await settle()
  assert.deepEqual(saved, ['edited'])
})

test('an edit during a save waits for it, so saves never overlap', async (t) => {
  const calls = []
  const { saver } = setup(t, (snapshot) => {
    const call = deferred()
    calls.push({ snapshot, ...call })
    return call.promise
  })
  saver.update('first')
  t.mock.timers.tick(2000)
  saver.update('second')
  t.mock.timers.tick(2000)
  await settle()
  assert.deepEqual(
    calls.map((call) => call.snapshot),
    ['first']
  )
  calls[0].resolve()
  await settle()
  assert.deepEqual(
    calls.map((call) => call.snapshot),
    ['first', 'second']
  )
})

test('flush during a save sends the newer edit after it', async (t) => {
  const calls = []
  const { saver } = setup(t, (snapshot) => {
    const call = deferred()
    calls.push({ snapshot, ...call })
    return call.promise
  })
  saver.update('first')
  t.mock.timers.tick(2000)
  saver.update('second')
  const flushed = saver.flush()
  calls[0].resolve()
  await settle()
  calls[1].resolve()
  await flushed
  assert.deepEqual(
    calls.map((call) => call.snapshot),
    ['first', 'second']
  )
  assert.equal(saver.hasUnsavedChanges(), false)
})

test('reverting during a save still saves the reverted value', async (t) => {
  const calls = []
  const { saver } = setup(t, (snapshot) => {
    const call = deferred()
    calls.push({ snapshot, ...call })
    return call.promise
  })
  saver.update('changed')
  t.mock.timers.tick(2000)
  saver.update('loaded')
  calls[0].resolve()
  await settle()
  t.mock.timers.tick(2000)
  await settle()
  assert.deepEqual(
    calls.map((call) => call.snapshot),
    ['changed', 'loaded']
  )
})

test('reverting before the debounce cancels the save', async (t) => {
  const { saver, saved, statuses } = setup(t)
  saver.update('changed')
  saver.update('loaded')
  t.mock.timers.tick(5000)
  await settle()
  assert.deepEqual(saved, [])
  assert.equal(statuses.at(-1), 'idle')
})

test('a conflict is not retried and stays unsaved', async (t) => {
  let attempts = 0
  const { saver, statuses } = setup(t, () => {
    attempts++
    return Promise.resolve('conflict')
  })
  saver.update('edited')
  t.mock.timers.tick(2000)
  await settle()
  t.mock.timers.tick(60_000)
  await settle()
  assert.equal(attempts, 1)
  assert.equal(statuses.at(-1), 'error')
  assert.equal(saver.hasUnsavedChanges(), true)
})

test('a failed save is retried and then reports an error', async (t) => {
  let attempts = 0
  const { saver, statuses } = setup(t, () => {
    attempts++
    return Promise.reject(new Error('offline'))
  })
  saver.update('edited')
  for (const wait of [2000, 2000, 5000, 15000, 60000]) {
    t.mock.timers.tick(wait)
    await settle()
  }
  assert.equal(attempts, 4)
  assert.equal(statuses.at(-1), 'error')
  assert.equal(saver.hasUnsavedChanges(), true)
})

test('a later flush retries a snapshot that failed to save', async (t) => {
  let fail = true
  const saved = []
  const { saver } = setup(t, (snapshot) => {
    if (fail) return Promise.reject(new Error('offline'))
    saved.push(snapshot)
    return Promise.resolve()
  })
  saver.update('edited')
  t.mock.timers.tick(2000)
  await settle()
  fail = false
  await saver.flush()
  assert.deepEqual(saved, ['edited'])
})

test('sendPending sends the newest edit without waiting on a running save', async (t) => {
  const calls = []
  const { saver } = setup(t, (snapshot) => {
    const call = deferred()
    calls.push({ snapshot, ...call })
    return call.promise
  })
  saver.update('first')
  t.mock.timers.tick(2000)
  saver.update('second')
  saver.sendPending()
  assert.deepEqual(
    calls.map((call) => call.snapshot),
    ['first', 'second']
  )
})

test('sendPending saves right away when nothing is running', async (t) => {
  const { saver, saved } = setup(t)
  saver.update('edited')
  saver.sendPending()
  await settle()
  assert.deepEqual(saved, ['edited'])
})

test('a given baseline makes the first update a real edit', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const saved = []
  const saver = createAutoSaver({
    save: (snapshot) => {
      saved.push(snapshot)
      return Promise.resolve()
    },
    onStatus: () => {},
    baseline: ''
  })
  saver.update('["Frontend"]')
  t.mock.timers.tick(2000)
  await settle()
  assert.deepEqual(saved, ['["Frontend"]'])
})

test('cancel drops a debounced edit', async (t) => {
  const { saver, saved } = setup(t)
  saver.update('agent edit')
  saver.cancel()
  t.mock.timers.tick(5000)
  await saver.flush()
  assert.deepEqual(saved, [])
})

test('a retry keeps the revision of the snapshot it retries', async (t) => {
  const calls = []
  let fail = true
  const { saver } = setup(t, (snapshot, revision) => {
    calls.push({ snapshot, revision })
    return fail ? Promise.reject(new Error('offline')) : Promise.resolve()
  })
  saver.update('edited')
  t.mock.timers.tick(2000)
  await settle()
  fail = false
  t.mock.timers.tick(2000)
  await settle()
  assert.equal(calls.length, 2)
  assert.equal(calls[1].revision, calls[0].revision)
})

test('sendPending sends a newer revision than the running save', async (t) => {
  const calls = []
  const { saver } = setup(t, (snapshot, revision) => {
    calls.push({ snapshot, revision })
    return new Promise(() => {})
  })
  saver.update('first')
  t.mock.timers.tick(2000)
  saver.update('second')
  saver.sendPending()
  assert.deepEqual(
    calls.map((call) => call.snapshot),
    ['first', 'second']
  )
  assert.ok(calls[1].revision > calls[0].revision)
})

test('adopt replaces the baseline and does not save that content', async (t) => {
  const { saver, saved } = setup(t)
  saver.update('edited')
  saver.adopt('server')
  t.mock.timers.tick(5000)
  await settle()
  assert.deepEqual(saved, [])
  assert.equal(saver.hasUnsavedChanges(), false)
  saver.update('server plus')
  await saver.flush()
  assert.deepEqual(saved, ['server plus'])
})

test('updating to the adopted snapshot drops an in-flight conflict', async (t) => {
  const calls = []
  const { saver } = setup(t, (snapshot) => {
    const call = deferred()
    calls.push({ snapshot, ...call })
    return call.promise
  })
  saver.update('local')
  t.mock.timers.tick(2000)
  saver.adopt('server')
  calls[0].resolve('conflict')
  await settle()
  saver.update('server')
  assert.equal(saver.hasUnsavedChanges(), false)
  t.mock.timers.tick(5000)
  await settle()
  assert.deepEqual(
    calls.map((call) => call.snapshot),
    ['local']
  )
})

test('overwrite saves even when the snapshot matches the baseline', async (t) => {
  const { saver, saved } = setup(t)
  saver.overwrite('loaded')
  await saver.flush()
  assert.deepEqual(saved, ['loaded'])
  assert.equal(saver.hasUnsavedChanges(), false)
})

test('a later saver in the page outranks an earlier one', async (t) => {
  const revisions = []
  const record = (_snapshot, revision) => {
    revisions.push(revision)
    return Promise.resolve()
  }
  const old = setup(t, record).saver
  old.update('old edit')
  const replacement = createAutoSaver({ save: record, onStatus: () => {} })
  replacement.update('loaded')
  replacement.update('new edit')
  await replacement.flush()
  await old.flush()
  assert.equal(revisions.length, 2)
  assert.ok(revisions[0] > revisions[1])
})
