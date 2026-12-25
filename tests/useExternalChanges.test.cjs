/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { join } = require('node:path')
const test = require('node:test')
const { load } = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

const src = (path) => join(__dirname, '../src', path)
const settle = () => new Promise((resolve) => setImmediate(resolve))

// Runs useExternalChanges with a fake React: effects run once, state lives
// between renders, and render() calls the hook again like a re-render would.
function setup({
  version = 5,
  base = 4,
  reviewing = false,
  recovering = false
} = {}) {
  const sync = load(src('lib/externalChanges.ts'), {})
  const versions = load(src('lib/resumeVersion.ts'), {})
  const env = {
    calls: [],
    toasts: [],
    loads: [],
    serverVersion: version,
    status: 200,
    focusedInForm: false,
    reviewing,
    intervals: [],
    loadResult: { content: { basics: { name: 'Server' } }, version }
  }
  versions.setResumeBaseVersion('r', base)
  const saver = {
    unsaved: false,
    hasUnsavedChanges: () => saver.unsaved,
    cancel: () => env.calls.push('cancel'),
    overwrite: (snapshot) =>
      env.calls.push(['overwrite', snapshot, versions.resumeBaseVersion('r')]),
    flush: async () => env.calls.push('flush')
  }
  sync.bindSaver('r', saver)
  global.document = {
    hidden: false,
    get activeElement() {
      return env.focusedInForm ? { closest: () => ({}) } : null
    },
    addEventListener() {},
    removeEventListener() {}
  }
  global.fetch = async () => ({
    ok: env.status === 200,
    status: env.status,
    json: async () => ({ version: env.serverVersion })
  })
  const realSetInterval = global.setInterval
  const realClearInterval = global.clearInterval
  global.setInterval = (fn) => {
    env.intervals.push({ fn, cleared: false })
    return env.intervals.length - 1
  }
  global.clearInterval = (id) => {
    if (env.intervals[id]) env.intervals[id].cleared = true
  }
  const state = []
  let slot = 0
  let effectRan = false
  const react = {
    useState: (initial) => {
      const index = slot++
      if (!(index in state)) state[index] = initial
      return [state[index], (value) => (state[index] = value)]
    },
    useRef: (initial) => {
      const index = slot++
      if (!(index in state)) state[index] = { current: initial }
      return state[index]
    },
    useEffect: (effect) => {
      if (effectRan) return
      effectRan = true
      env.cleanup = effect()
    }
  }
  const { useExternalChanges } = load(src('hooks/useExternalChanges.ts'), {
    react,
    jotai: {
      useAtomValue: (atom) =>
        atom === 'edits'
          ? env.reviewing
            ? [{ status: 'pending' }]
            : []
          : { basics: { name: 'Mine' } }
    },
    '@tanstack/react-query': {
      useQueryClient: () => ({}),
      isCancelledError: (error) => !!error?.cancelled
    },
    '@/atoms/agentEdits': { agentPendingEditsAtom: 'edits' },
    '@/atoms/formData': { formDataAtom: 'form' },
    '@/components/ui/sonner': { toast: (text) => env.toasts.push(text) },
    '@/lib/externalChanges': sync,
    '@/lib/resumeVersion': versions,
    '@/lib/resumeCache': {
      loadResume: async () => {
        env.loads.push(1)
        if (env.loadError?.length) throw env.loadError.shift()
        return env.loadResult
      }
    }
  })
  const applied = []
  const render = () => {
    slot = 0
    return useExternalChanges({
      resumeId: 'r',
      account: 'alice',
      ready: true,
      recovering,
      applyServer: (data, discardLocal) => applied.push({ data, discardLocal })
    })
  }
  env.render = render
  env.applied = applied
  env.sync = sync
  env.versions = versions
  env.saver = saver
  env.check = async () => {
    env.intervals[0].fn()
    await settle()
    await settle()
  }
  env.restore = () => {
    global.setInterval = realSetInterval
    global.clearInterval = realClearInterval
    delete global.document
    delete global.fetch
  }
  render()
  return env
}

test('a newer version with nothing local reloads quietly once', async (t) => {
  const env = setup()
  t.after(env.restore)
  await env.check()
  assert.equal(env.applied.length, 1)
  assert.equal(env.applied[0].discardLocal, false)
  assert.equal(env.toasts.length, 1)
  assert.equal(env.render().changedElsewhere, false)
})

// A reload counts as saved, so autosave would delete the backup of the edits.
test('edits waiting to be restored show the banner instead of reloading', async (t) => {
  const env = setup({ recovering: true })
  t.after(env.restore)
  await env.check()
  assert.equal(env.applied.length, 0)
  assert.equal(env.render().changedElsewhere, true)
})

test('a focused input or an agent review shows the banner instead of reloading', async (t) => {
  const focused = setup()
  t.after(focused.restore)
  focused.focusedInForm = true
  await focused.check()
  assert.equal(focused.applied.length, 0)
  assert.equal(focused.loads.length, 0)
  assert.equal(focused.render().changedElsewhere, true)

  const reviewing = setup({ reviewing: true })
  t.after(reviewing.restore)
  await reviewing.check()
  assert.equal(reviewing.applied.length, 0)
  const view = reviewing.render()
  assert.equal(view.changedElsewhere, true)
  assert.equal(view.reviewing, true)
})

test('checks skip while autosave has edits, and the same version does nothing', async (t) => {
  const busy = setup()
  t.after(busy.restore)
  busy.saver.unsaved = true
  await busy.check()
  assert.equal(busy.loads.length, 0)
  assert.equal(busy.render().changedElsewhere, false)

  const same = setup({ version: 4, base: 4 })
  t.after(same.restore)
  await same.check()
  assert.equal(same.loads.length, 0)
  assert.equal(same.applied.length, 0)
})

test('a check that starts while one is running is skipped', async (t) => {
  const env = setup()
  t.after(env.restore)
  env.intervals[0].fn()
  env.intervals[0].fn()
  await settle()
  await settle()
  assert.equal(env.loads.length, 1)
  assert.equal(env.applied.length, 1)
})

test('401 or 404 stops the checks', async (t) => {
  const env = setup()
  t.after(env.restore)
  env.status = 404
  await env.check()
  assert.equal(env.intervals[0].cleared, true)
  assert.equal(env.applied.length, 0)
})

test('a 409 for this resume with a newer version shows the banner', async (t) => {
  const env = setup()
  t.after(env.restore)
  env.sync.noteSaveConflict('other', 9)
  env.sync.noteSaveConflict('r', 4)
  assert.equal(env.render().changedElsewhere, false)
  env.sync.noteSaveConflict('r', 6)
  assert.equal(env.render().changedElsewhere, true)
})

test('keep mine saves the form with the server version as its base', async (t) => {
  const env = setup()
  t.after(env.restore)
  env.sync.noteSaveConflict('r', 6)
  await env.render().keepMine()
  assert.deepEqual(env.calls, [
    ['overwrite', JSON.stringify({ basics: { name: 'Mine' } }), 6],
    'flush'
  ])
  assert.equal(env.render().changedElsewhere, false)
})

test('load latest cancels the pending save, retries a cancelled read, then applies', async (t) => {
  const env = setup()
  t.after(env.restore)
  env.sync.noteSaveConflict('r', 6)
  env.loadError = [{ cancelled: true }]
  await env.render().loadLatest()
  assert.equal(env.calls[0], 'cancel')
  assert.equal(env.loads.length, 2)
  assert.deepEqual(env.applied, [{ data: env.loadResult, discardLocal: true }])
  const view = env.render()
  assert.equal(view.changedElsewhere, false)
  assert.equal(view.loading, false)
})

test('load latest shows a message when the read fails', async (t) => {
  const env = setup()
  t.after(env.restore)
  env.loadError = [new Error('offline')]
  await env.render().loadLatest()
  assert.equal(env.applied.length, 0)
  assert.deepEqual(env.toasts, [
    'Could not load the latest version. Try again.'
  ])
})

test('closing the editor stops checks and clears the banner', (t) => {
  const env = setup()
  t.after(env.restore)
  env.sync.noteSaveConflict('r', 6)
  env.cleanup()
  assert.equal(env.intervals[0].cleared, true)
  assert.equal(env.render().changedElsewhere, false)
})
