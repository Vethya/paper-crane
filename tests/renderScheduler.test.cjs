/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { webcrypto, createHash } = require('node:crypto')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { test } = require('node:test')
const vm = require('node:vm')
const ts = require('typescript')
/* eslint-enable @typescript-eslint/no-require-imports */

const source = ts.transpileModule(
  readFileSync(join(__dirname, '../src/lib/renderScheduler.ts'), 'utf8'),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020
    }
  }
).outputText
const opts = { cmd: 'pdflatex' }
const request = (texDoc, owner = 'resume') => ({ texDoc, opts, owner })
const stale = { status: 'stale' }
const skipped = { status: 'skipped', built: false }
const built = { status: 'skipped', built: true }
const plain = (value) => JSON.parse(JSON.stringify(value))

function deferred() {
  let resolve, reject
  const promise = new Promise((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}
async function flush() {
  await new Promise(setImmediate)
}
// Real Web Crypto digests finish off the event loop, so wait by time, not by tick count.
async function waitFor(predicate, timeoutMs = 2000) {
  const deadline = Date.now() + timeoutMs
  while (!predicate()) {
    if (Date.now() > deadline) assert.fail('Expected scheduler progress')
    await flush()
  }
}
function harness(hash = (value) => value) {
  const exports = {},
    calls = [],
    revoked = [],
    digests = []
  vm.runInNewContext(source, {
    exports,
    TextEncoder,
    Uint8Array,
    crypto: {
      subtle: {
        digest(algorithm, data) {
          digests.push({ algorithm, data: new TextDecoder().decode(data) })
          return webcrypto.subtle.digest(algorithm, data)
        }
      }
    },
    URL: { revokeObjectURL: (url) => revoked.push(url) }
  })
  const scheduler = exports.createRenderScheduler({
    compile(texDoc, options) {
      const result = deferred()
      calls.push({ texDoc, options, ...result })
      return result.promise
    },
    ...(hash === null ? {} : { hash })
  })
  return { ...scheduler, calls, revoked, digests }
}

test('latest wins with one compile and only the newest pending request', async () => {
  const h = harness()
  const a = h.request(request('a'))
  await waitFor(() => h.calls.length === 1)
  const b = h.request(request('b'))
  await flush()
  const c = h.request(request('c'))
  assert.deepEqual(plain(await b), stale)
  assert.equal(h.calls.length, 1)
  h.calls[0].resolve('blob:a')
  assert.deepEqual(plain(await a), stale)
  assert.deepEqual(h.revoked, ['blob:a'])
  await waitFor(() => h.calls.length === 2)
  assert.equal(h.calls[1].texDoc, 'c')
  h.calls[1].resolve('blob:c')
  assert.deepEqual(plain(await c), { status: 'done', url: 'blob:c' })
  assert.deepEqual(h.revoked, ['blob:a'])
})

test('stale errors are discarded, current errors reject, and failure is retryable', async () => {
  const h = harness()
  const a = h.request(request('a'))
  await waitFor(() => h.calls.length === 1)
  const b = h.request(request('b'))
  const failure = new Error('Current failure')
  const rejection = assert.rejects(b, (error) => error === failure)
  h.calls[0].reject(new Error('Stale failure'))
  assert.deepEqual(plain(await a), stale)
  await waitFor(() => h.calls.length === 2)
  h.calls[1].reject(failure)
  await rejection
  const retry = h.request(request('b'))
  await waitFor(() => h.calls.length === 3)
  h.calls[2].resolve('blob:retry')
  assert.equal((await retry).url, 'blob:retry')
})

test('hash skip covers running, pending, and last successful work', async () => {
  const h = harness()
  const a = h.request(request('a'))
  await waitFor(() => h.calls.length === 1)
  assert.deepEqual(plain(await h.request(request('a'))), skipped)
  const b = h.request(request('b'))
  await flush()
  assert.deepEqual(plain(await h.request(request('b'))), skipped)
  h.calls[0].resolve('blob:a')
  assert.deepEqual(plain(await a), stale)
  await waitFor(() => h.calls.length === 2)
  h.calls[1].resolve('blob:b')
  await b
  assert.deepEqual(plain(await h.request(request('b'))), built)
  assert.equal(h.calls.length, 2)
})

for (const phase of ['running', 'pending', 'successful']) {
  test(`force bypasses the ${phase} hash`, async () => {
    const h = harness()
    const a = h.request(request('a'))
    await waitFor(() => h.calls.length === 1)
    let original = a
    if (phase === 'pending') {
      original = h.request(request('b'))
      await flush()
    } else if (phase === 'successful') {
      h.calls[0].resolve('blob:a')
      await a
    }
    const forced = h.request(request(phase === 'pending' ? 'b' : 'a'), {
      force: true
    })
    await flush()
    if (phase !== 'successful') {
      h.calls[0].resolve('blob:old')
      assert.deepEqual(plain(await a), stale)
      if (phase === 'pending') assert.deepEqual(plain(await original), stale)
    }
    await waitFor(() => h.calls.length === 2)
    h.calls[1].resolve('blob:forced')
    assert.deepEqual(plain(await forced), {
      status: 'done',
      url: 'blob:forced'
    })
  })
}

test('invalidate drops pending work, discards running results, and resets hashes', async () => {
  const h = harness()
  const a = h.request(request('a'))
  await waitFor(() => h.calls.length === 1)
  const b = h.request(request('b'))
  await flush()
  h.invalidate()
  assert.deepEqual(plain(await b), stale)
  const c = h.request(request('a', 'other'))
  h.calls[0].resolve('blob:a')
  assert.deepEqual(plain(await a), stale)
  await waitFor(() => h.calls.length === 2)
  h.calls[1].resolve('blob:c')
  await c
  h.invalidate()
  const d = h.request(request('a', 'other'))
  await waitFor(() => h.calls.length === 3)
  h.calls[2].resolve('blob:d')
  await d
  assert.deepEqual(h.revoked, ['blob:a'])
})

test('invalidate also suppresses errors and hashing still in flight', async () => {
  const hash = deferred()
  const h = harness(() => hash.promise)
  const a = h.request(request('a'))
  h.invalidate()
  hash.reject(new Error('Stale hash'))
  assert.deepEqual(plain(await a), stale)
  assert.equal(h.calls.length, 0)
  const compiling = harness()
  const b = compiling.request(request('b'))
  await waitFor(() => compiling.calls.length === 1)
  compiling.invalidate()
  compiling.calls[0].reject(new Error('Stale compile'))
  assert.deepEqual(plain(await b), stale)
})

test('hash completion order cannot reorder requests or publish obsolete work', async () => {
  const hashes = new Map()
  const h = harness((value) => {
    const result = deferred()
    hashes.set(JSON.parse(value)[0], result)
    return result.promise
  })
  const a = h.request(request('a'))
  await flush()
  hashes.get('a').resolve('a')
  await waitFor(() => h.calls.length === 1)
  const b = h.request(request('b'))
  const c = h.request(request('c'))
  await flush()
  h.calls[0].resolve('blob:a')
  let published = false
  a.then(() => {
    published = true
  })
  await flush()
  assert.equal(published, false)
  hashes.get('c').resolve('c')
  assert.deepEqual(plain(await a), stale)
  await waitFor(() => h.calls.length === 2)
  hashes.get('b').resolve('b')
  assert.deepEqual(plain(await b), stale)
  h.calls[1].resolve('blob:c')
  assert.equal((await c).url, 'blob:c')
  assert.deepEqual(
    h.calls.map((call) => call.texDoc),
    ['a', 'c']
  )
})

test('last successful hash can supersede different running work', async () => {
  const h = harness()
  const a = h.request(request('a'))
  await waitFor(() => h.calls.length === 1)
  h.calls[0].resolve('blob:a')
  await a
  const b = h.request(request('b'))
  await waitFor(() => h.calls.length === 2)
  assert.deepEqual(plain(await h.request(request('a'))), built)
  h.calls[1].reject(new Error('Superseded by existing preview'))
  assert.deepEqual(plain(await b), stale)
  assert.equal(h.calls.length, 2)
})

test('owner and options changes do not skip', async () => {
  const h = harness()
  for (const input of [
    request('a'),
    request('a', 'other'),
    { ...request('a', 'other'), opts: { cmd: 'xelatex' } }
  ]) {
    const result = h.request(input)
    const index = h.calls.length
    await waitFor(() => h.calls.length === index + 1)
    h.calls[index].resolve(`blob:${index}`)
    assert.equal((await result).status, 'done')
  }
})

test('default hash is SHA-256 of the source and options JSON', async () => {
  const h = harness(null)
  const a = h.request(request('a'))
  await waitFor(() => h.calls.length === 1)
  h.calls[0].resolve('blob:a')
  await a
  assert.deepEqual(plain(await h.request(request('a'))), built)
  assert.equal(h.digests.length, 2)
  const serialized = JSON.stringify(['a', opts])
  assert.deepEqual(h.digests[0], { algorithm: 'SHA-256', data: serialized })
  assert.equal(createHash('sha256').update(serialized).digest('hex').length, 64)
})

test('current hash errors reject, stale hash errors disappear, and the queue recovers', async () => {
  const hashes = []
  const h = harness(() => {
    const result = deferred()
    hashes.push(result)
    return result.promise
  })
  const a = h.request(request('a'))
  const b = h.request(request('b'))
  const failure = new Error('Current hash failure')
  const rejected = assert.rejects(b, (error) => error === failure)
  await flush()
  hashes[1].reject(failure)
  await rejected
  hashes[0].reject(new Error('Stale hash failure'))
  assert.deepEqual(plain(await a), stale)
  const retry = h.request(request('b'))
  await flush()
  hashes[2].resolve('b')
  await waitFor(() => h.calls.length === 1)
  h.calls[0].resolve('blob:retry')
  assert.equal((await retry).url, 'blob:retry')
})

test('returning to a superseded running document schedules a publishable render', async () => {
  const h = harness()
  const firstA = h.request(request('a'))
  await waitFor(() => h.calls.length === 1)
  const b = h.request(request('b'))
  await flush()
  const finalA = h.request(request('a'))
  assert.deepEqual(plain(await b), stale)
  h.calls[0].resolve('blob:stale-a')
  assert.deepEqual(plain(await firstA), stale)
  await waitFor(() => h.calls.length === 2)
  assert.equal(h.calls[1].texDoc, 'a')
  h.calls[1].resolve('blob:current-a')
  assert.deepEqual(plain(await finalA), {
    status: 'done',
    url: 'blob:current-a'
  })
  assert.deepEqual(h.revoked, ['blob:stale-a'])
})

// Run Form's real hooks with controlled effects, timers, atoms, and compiler.
// `saved` is what the server returns for a signed-in user's resume, or a
// function that returns it for an ID.
function formHarness(saved) {
  const slots = [],
    marked = [],
    messages = [],
    toasts = [],
    photoRequests = [],
    photoTimers = [],
    photosSet = []
  const now = { value: 0 }
  let photo = null
  let slot = 0
  let resume = { url: '', isLoading: false, isError: false }
  let values = {},
    changed,
    timer
  const noop = () => {}
  const store = { get: (atom) => (atom === 'photo' ? photo : resume) }
  const setResume = (update) => {
    resume = typeof update === 'function' ? update(resume) : update
  }
  const form = {
    getValues: () => values,
    reset: (content) => {
      values = content
    },
    trigger: async () => true,
    handleSubmit: (callback) => callback,
    watch(callback) {
      changed = callback
      return { unsubscribe() {} }
    }
  }
  function load(path, modules = {}, globals = {}) {
    const exports = {}
    const compiled = ts.transpileModule(
      readFileSync(join(__dirname, '..', path), 'utf8'),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2020,
          jsx: ts.JsxEmit.ReactJSX
        }
      }
    ).outputText
    vm.runInNewContext(compiled, {
      exports,
      require: (name) => modules[name] ?? {},
      structuredClone,
      ...globals
    })
    return exports
  }
  const photos = load(
    'src/lib/resumePhoto.ts',
    {},
    {
      btoa,
      AbortSignal: {
        timeout(delay) {
          const limit = new AbortController()
          photoTimers.push({ run: () => limit.abort(), delay })
          return limit.signal
        }
      },
      // Like the browser's, it ends when its signal is aborted.
      fetch(url, init) {
        const request = { url, init, ...deferred() }
        init?.signal?.addEventListener('abort', () =>
          request.reject(init.signal.reason)
        )
        photoRequests.push(request)
        return request.promise
      }
    }
  )
  const h = harness()
  // Keeps a hook's value until one of its dependencies changes.
  const hook = (create, deps, code = create) => {
    const index = slot++
    const last = slots[index]
    if (!last || deps.some((dep, i) => dep !== last.deps[i]))
      slots[index] = { value: create(), deps, code: String(code) }
    return slots[index].value
  }
  // Finds a hook by its code, so a new hook in Form does not move the others.
  const find = (text) => {
    const found = slots.filter(({ code }) => code.includes(text))
    assert.equal(found.length, 1, `hooks in Form with "${text}"`)
    return found[0].value
  }
  const hooks = {
    owner: () => find('missingPhoto: null'),
    ownerEffect: () => find('scheduler.invalidate()'),
    photoEffect: () => find('() => clearMissingPhoto'),
    generate: () => find('scheduler.request('),
    loadEffect: () => find('function loadData()'),
    autoEffect: () => find('formContext.trigger()')
  }
  const none = []
  let params = { get: () => null }
  const queryClient = {}
  const setPhoto = (url) => {
    photo = url
    photosSet.push(url)
  }
  let stopAuto, startedAuto, stopPhoto, startedPhoto, formProps, external
  let stops = []
  const setMarked = (payload) => marked.push(payload)
  const { Form } = load(
    'src/components/generator/Form/index.tsx',
    {
      react: {
        useState: (initial) => [initial, noop],
        useEffect: (effect, deps) => hook(() => effect, deps, effect),
        useCallback: (callback, deps) => hook(() => callback, deps, callback),
        useMemo: hook
      },
      'react/jsx-runtime': {
        jsx: (type, props) => {
          if (type === 'form') formProps = props
        },
        jsxs: (type, props) => {
          if (type === 'form') formProps = props
        }
      },
      '@/hooks/useExternalChanges': {
        useExternalChanges: (options) => {
          external = options
          return {}
        }
      },
      'next/navigation': { useSearchParams: () => params },
      '@tanstack/react-query': { useQueryClient: () => queryClient },
      '@/components/providers/QueryProvider': {
        useQueryAccount: () => (saved ? 'user-1' : null)
      },
      '@/lib/resumeCache': {
        loadResume: async (client, account, id) =>
          typeof saved === 'function' ? saved(id) : saved
      },
      '@/lib/resumeVersion': { setResumeBaseVersion: noop },
      '@/lib/externalChanges': { boundSaver: noop },
      '../../../lib/draftRecovery': {
        readDraft: noop,
        findRecovery: noop,
        clearDraft: noop
      },
      '@/db/auth-client': {
        authClient: { useSession: () => ({ isPending: false }) }
      },
      'react-hook-form': { useForm: () => form },
      jotai: {
        useStore: () => store,
        useAtom(atom) {
          if (atom === 'photo') return [photo, setPhoto]
          return [false, atom === 'resume' ? setResume : noop]
        },
        useAtomValue: () => none,
        useSetAtom: (atom) => (atom === 'built' ? setMarked : noop)
      },
      '../../../atoms/resume': {
        resumeAtom: 'resume',
        resumePhotoAtom: 'photo',
        markBuiltAtom: 'built'
      },
      '../../../lib/resumePhoto': photos,
      '../../../lib/templates/photo': load('src/lib/templates/photo.ts'),
      '../../ui/sonner': {
        toast: {
          error: (message, options) => {
            toasts.push({ ...options, open: true })
            return messages.push(message)
          },
          dismiss(id) {
            assert.ok(id, 'dismissing without an ID closes every message')
            toasts[id - 1].open = false
          }
        }
      },
      '../../../lib/resumeBuild': load('src/lib/resumeBuild.ts'),
      '../../../lib/renderScheduler': { createRenderScheduler: () => h },
      // A template fixture where empty work entries leave the LaTeX unchanged.
      '../../../lib/templates': {
        default(payload, photo) {
          const texDoc = JSON.stringify(payload.basics ?? {})
          return photo && payload.selectedTemplate === 10
            ? { texDoc: `${texDoc}+photo`, opts: { ...opts, photo } }
            : { texDoc, opts }
        }
      },
      clsx: { default: () => '' },
      'tailwind-merge': { twMerge: () => '' }
    },
    {
      Date: { now: () => now.value },
      document: {
        hidden: false,
        getElementById: (id) =>
          id === formProps.id ? { requestSubmit: formProps.onSubmit } : null,
        addEventListener() {},
        removeEventListener() {}
      },
      localStorage: { getItem: () => null },
      setTimeout: (callback) => {
        timer = callback
        return 1
      },
      clearTimeout: () => {
        timer = undefined
      },
      URL: { revokeObjectURL: (url) => h.revoked.push(url) }
    }
  )
  const render = () => {
    slot = 0
    Form({})
  }
  render()
  return {
    ...h,
    marked,
    messages,
    toasts,
    now,
    photoRequests,
    photoTimers,
    photosSet,
    setPhoto,
    get external() {
      return external
    },
    get owner() {
      return hooks.owner()
    },
    get generate() {
      return hooks.generate()
    },
    open(id) {
      params = { get: () => id }
      render()
    },
    // Leaves the open resume and loads another, in React's effect order.
    visit(id) {
      stops.forEach((stop) => stop?.())
      this.open(id)
      stops = [hooks.ownerEffect()(), hooks.loadEffect()()]
    },
    startOwner: () => hooks.ownerEffect()(),
    // Reruns the effect that closes the message, if it changed.
    startPhoto() {
      if (hooks.photoEffect() === startedPhoto) return
      stopPhoto?.()
      startedPhoto = hooks.photoEffect()
      stopPhoto = startedPhoto()
    },
    get resume() {
      return resume
    },
    startLoad: () => hooks.loadEffect()(),
    startAuto() {
      startedAuto = hooks.autoEffect()
      stopAuto = startedAuto()
    },
    // Renders Form again and, like React, reruns the effect if it changed.
    rerender() {
      render()
      if (!startedAuto || hooks.autoEffect() === startedAuto) return
      stopAuto()
      this.startAuto()
    },
    get values() {
      return values
    },
    setValues(payload) {
      values = payload
    },
    // A timer fires once.
    runTimer() {
      const run = timer
      timer = undefined
      return run?.()
    },
    async change(payload) {
      values = payload
      changed()
      await timer?.()
    }
  }
}

test('empty guest content skips initially, but renders after clearing an existing preview', async () => {
  const h = formHarness()
  h.startAuto()
  await h.change({ basics: { name: '' }, work: [] })
  assert.equal(h.calls.length, 0)
  const populated = h.change({ basics: { name: 'Ada' } })
  await waitFor(() => h.calls.length === 1)
  h.calls[0].resolve('blob:populated')
  await populated
  const cleared = h.change({ basics: { name: '' }, work: [] })
  await waitFor(() => h.calls.length === 2)
  assert.equal(h.calls[1].texDoc, JSON.stringify({ name: '' }))
  h.calls[1].resolve('blob:empty')
  await cleared
  assert.equal(h.resume.url, 'blob:empty')
  assert.equal(h.resume.isLoading, false)
})

test('successful skip marks the unfiltered payload built and clears loading', async () => {
  const h = formHarness()
  const payload = { basics: { name: 'Ada' } }
  const first = h.generate(payload)
  await waitFor(() => h.calls.length === 1)
  h.calls[0].resolve('blob:preview')
  await first
  const withEmptyWork = { ...payload, work: [{ company: '', highlights: [] }] }
  await h.generate(withEmptyWork)
  assert.equal(h.calls.length, 1)
  assert.deepEqual(plain(h.marked), [payload, withEmptyWork])
  assert.deepEqual(plain(h.resume), {
    url: 'blob:preview',
    isLoading: false,
    isError: false
  })
})

test('in-flight skip does not mark unbuilt data or clear another render loading state', async () => {
  const h = formHarness()
  const payload = { basics: { name: 'Ada' } }
  const first = h.generate(payload)
  await waitFor(() => h.calls.length === 1)
  await h.generate({ ...payload, work: [{ company: '', highlights: [] }] })
  assert.deepEqual(h.marked, [])
  assert.equal(h.resume.isLoading, true)
  h.calls[0].resolve('blob:preview')
  await first
  assert.deepEqual(plain(h.marked), [payload])
  assert.equal(h.resume.isLoading, false)
})

for (const guard of ['inactive owner', 'cancelled commit']) {
  test(`successful skip cannot mark built for ${guard}`, async () => {
    const h = formHarness()
    const payload = { basics: { name: 'Ada' } }
    const first = h.generate(payload)
    await waitFor(() => h.calls.length === 1)
    h.calls[0].resolve('blob:preview')
    await first
    const skipped = h.generate(
      { ...payload, work: [] },
      () => guard !== 'cancelled commit'
    )
    if (guard === 'inactive owner') h.owner.active = false
    await skipped
    assert.deepEqual(plain(h.marked), [payload])
  })
}

// What loading `new Response('photo')` gives.
const PHOTO = btoa('photo')
const ADA = { basics: { name: 'Ada' }, selectedTemplate: 10 }
const failPhoto = (h, index = 0) =>
  h.photoRequests[index].reject(new Error('Offline'))
async function finishPhoto(h) {
  await waitFor(() => h.photoRequests.length === 1)
  h.photoRequests[0].resolve(new Response('photo'))
}
async function finish(h, index, url) {
  await waitFor(() => h.calls.length === index + 1)
  h.calls[index].resolve(url)
}

test('a photo that cannot load is left out, and the user is told once', async () => {
  const h = formHarness()
  h.setPhoto('photo-1')
  const first = h.generate(ADA)
  await waitFor(() => h.photoRequests.length === 1)
  assert.equal(h.calls.length, 0)
  failPhoto(h)
  await finish(h, 0, 'blob:first')
  await first
  assert.equal(h.calls[0].texDoc, '{"name":"Ada"}')
  assert.deepEqual(plain(h.marked), [ADA])
  assert.deepEqual(plain(h.resume), {
    url: 'blob:first',
    isLoading: false,
    isError: false
  })
  assert.equal(h.messages.length, 1)

  // A new photo that fails too is news.
  h.setPhoto('photo-2')
  const second = h.generate(ADA)
  await waitFor(() => h.photoRequests.length === 2)
  failPhoto(h, 1)
  await second
  assert.equal(h.messages.length, 2)
})

test('edits while a photo is failing still get a PDF and one message', async () => {
  const h = formHarness()
  h.setPhoto('photo-1')
  const renders = []
  for (let edit = 0; edit < 6; edit++) {
    renders.push(h.generate({ ...ADA, basics: { name: `Ada ${edit}` } }))
    await waitFor(() => h.photoRequests.length > 0)
    await flush()
  }
  failPhoto(h)
  await finish(h, 0, 'blob:last')
  await Promise.all(renders)
  assert.equal(h.photoRequests.length, 1)
  assert.equal(h.calls[0].texDoc, '{"name":"Ada 5"}')
  assert.equal(h.resume.url, 'blob:last')
  assert.equal(h.messages.length, 1)
})

test('an edit as the photo fails still tells the user', async () => {
  const h = formHarness()
  h.setPhoto('photo-1')
  const first = h.generate(ADA)
  await waitFor(() => h.photoRequests.length === 1)
  failPhoto(h)
  const second = h.generate({ ...ADA, basics: { name: 'Ada L' } })
  await finish(h, 0, 'blob:second')
  await Promise.all([first, second])
  assert.equal(h.resume.url, 'blob:second')
  assert.equal(h.messages.length, 1)
})

test('the rebuild after loading keeps the PDF made without the photo', async () => {
  const h = formHarness()
  h.setPhoto('photo-1')
  const loaded = h.generate(ADA)
  await waitFor(() => h.photoRequests.length === 1)
  failPhoto(h)
  // The rebuild starts while that PDF compiles, then again once it is done.
  await waitFor(() => h.calls.length === 1)
  await h.generate(ADA)
  h.calls[0].resolve('blob:loaded')
  await loaded
  await h.generate(ADA)
  assert.equal(h.photoRequests.length, 1)
  assert.equal(h.calls.length, 1)
  assert.equal(h.resume.url, 'blob:loaded')
  assert.deepEqual(h.revoked, [])
})

test('a failed photo is tried again after 30 seconds or by a manual rebuild', async () => {
  const h = formHarness()
  h.setPhoto('photo-1')
  const first = h.generate(ADA)
  await waitFor(() => h.photoRequests.length === 1)
  failPhoto(h)
  await finish(h, 0, 'blob:first')
  await first

  const manual = h.generate(ADA, undefined, true)
  await waitFor(() => h.photoRequests.length === 2)
  failPhoto(h, 1)
  await finish(h, 1, 'blob:manual')
  await manual
  // They asked again, so they hear the answer again.
  assert.equal(h.messages.length, 2)

  h.now.value = 29_000
  await h.generate(ADA)
  assert.equal(h.photoRequests.length, 2)
  h.now.value = 31_000
  const later = h.generate(ADA)
  await waitFor(() => h.photoRequests.length === 3)
  h.photoRequests[2].resolve(new Response('photo'))
  await finish(h, 2, 'blob:photo')
  await later
  assert.equal(h.calls[2].options.photo, PHOTO)
  assert.equal(h.resume.url, 'blob:photo')
  assert.equal(h.messages.length, 2)
  // The PDF has the photo now, so the message is no longer true.
  assert.equal(h.toasts[1].open, false)
})

test('an edit during a manual rebuild does not cancel it', async () => {
  const h = formHarness()
  h.setPhoto('photo-1')
  const first = h.generate(ADA)
  await waitFor(() => h.photoRequests.length === 1)
  failPhoto(h)
  await finish(h, 0, 'blob:first')
  await first

  const manual = h.generate(ADA, undefined, true)
  await waitFor(() => h.photoRequests.length === 2)
  // Typed and undone, so the content is what the last PDF already shows.
  const edit = h.generate(ADA)
  failPhoto(h, 1)
  await finish(h, 1, 'blob:manual')
  await Promise.all([manual, edit])
  assert.equal(h.resume.url, 'blob:manual')
})

test('an old build that fails shows no error while a newer one waits', async () => {
  const h = formHarness()
  const old = h.generate({ ...ADA, basics: { name: 'Grace' } })
  await waitFor(() => h.calls.length === 1)
  h.setPhoto('photo-1')
  const newer = h.generate(ADA)
  h.calls[0].reject(new Error('Expected: missing font'))
  await old
  assert.equal(h.resume.isError, false)
  assert.equal(h.resume.isLoading, true)
  await finishPhoto(h)
  await finish(h, 1, 'blob:newer')
  await newer
  assert.equal(h.resume.url, 'blob:newer')
})

test('opening the resume again soon after still tells the user', async () => {
  const h = formHarness({ content: ADA, photoId: 'p1' })
  for (const [visits, id] of ['resume-1', 'resume-2', 'resume-1'].entries()) {
    h.visit(id)
    await waitFor(() => h.photoRequests.length === visits + 1)
    failPhoto(h, visits)
    await finish(h, visits, `blob:${visits}`)
    await waitFor(() => h.resume.url === `blob:${visits}`)
    assert.equal(h.messages.length, visits + 1)
  }
})

test('Retry in the message builds the current content with the photo', async () => {
  const h = formHarness()
  h.setPhoto('photo-1')
  const first = h.generate(ADA)
  await waitFor(() => h.photoRequests.length === 1)
  failPhoto(h)
  await finish(h, 0, 'blob:first')
  await first
  assert.equal(h.toasts[0].action.label, 'Retry')

  // Edited after the message appeared.
  h.setValues({ ...ADA, basics: { name: 'Ada L' } })
  const retry = h.toasts[0].action.onClick()
  await waitFor(() => h.photoRequests.length === 2)
  h.photoRequests[1].resolve(new Response('photo'))
  await finish(h, 1, 'blob:photo')
  await retry
  await waitFor(() => h.resume.url === 'blob:photo')
  assert.equal(h.calls[1].texDoc, '{"name":"Ada L"}+photo')
  assert.equal(h.messages.length, 1)
})

test('the photo message goes away with its resume or photo', async () => {
  for (const leave of ['resume', 'photo', 'rebuild', 'template']) {
    const h = formHarness()
    const stop = h.startOwner()
    h.setPhoto('photo-1')
    h.rerender()
    h.startPhoto()
    void h.generate(ADA)
    await waitFor(() => h.photoRequests.length === 1)
    failPhoto(h)
    await finish(h, 0, 'blob:first')
    h.rerender()
    h.startPhoto()
    assert.equal(h.toasts[0].open, true)
    if (leave === 'resume') {
      stop()
      h.open('resume-2')
      h.startPhoto()
      // Loaded, so only the message's own check stops the click below.
      h.owner.ready = true
    }
    if (leave === 'photo') {
      h.setPhoto('photo-2')
      h.rerender()
      h.startPhoto()
    }
    if (leave === 'rebuild') void h.generate(ADA, undefined, true)
    if (leave === 'template') void h.generate({ ...ADA, selectedTemplate: 1 })
    assert.equal(h.toasts[0].open, false)

    // A click as it closes must not rebuild whichever resume is open now.
    if (leave !== 'resume') continue
    h.toasts[0].action.onClick()
    await flush()
    assert.equal(h.photoRequests.length, 1)
    assert.equal(h.calls.length, 1)
  }
})

test('a photo removed or replaced while it fails is not reported', async () => {
  for (const next of [null, 'photo-2']) {
    const h = formHarness()
    h.setPhoto('photo-1')
    void h.generate(ADA)
    await waitFor(() => h.photoRequests.length === 1)
    h.setPhoto(next)
    failPhoto(h)
    await flush()
    assert.deepEqual(h.messages, [])
  }
})

test('changing the photo rebuilds the preview without an edit', async () => {
  const h = formHarness()
  h.startAuto()
  const first = h.change(ADA)
  await finish(h, 0, 'blob:first')
  await first
  h.rerender()
  await h.runTimer()
  assert.equal(h.calls.length, 1)

  h.setPhoto('photo-1')
  h.rerender()
  const second = h.runTimer()
  await finishPhoto(h)
  await finish(h, 1, 'blob:photo')
  await second
  assert.equal(h.calls[1].options.photo, PHOTO)
  assert.equal(h.resume.url, 'blob:photo')
})

test('opening a resume clears the last photo, then sets its own', async () => {
  const h = formHarness({ content: ADA, photoId: 'p1' })
  h.open('resume-1')
  h.startLoad()
  assert.deepEqual(h.photosSet, [null])
  await finishPhoto(h)
  assert.deepEqual(h.photosSet, [null, '/api/resumes/resume-1/photo?v=p1'])
  // The first build already has it.
  await waitFor(() => h.calls.length === 1)
  assert.equal(h.calls[0].options.photo, PHOTO)
})

test('a reload after a change elsewhere also updates the photo', async () => {
  const h = formHarness({ content: ADA, photoId: 'p1' })
  h.open('resume-1')
  h.external.applyServer({ content: ADA, photoId: 'p2' }, false)
  assert.equal(h.photosSet.at(-1), '/api/resumes/resume-1/photo?v=p2')
  h.external.applyServer({ content: ADA }, false)
  assert.equal(h.photosSet.at(-1), null)
})

test('a resume that loads after another was opened is dropped', async () => {
  const loads = { 'resume-1': deferred(), 'resume-2': deferred() }
  const h = formHarness((id) => loads[id].promise)
  h.visit('resume-1')
  h.visit('resume-2')
  const second = { ...ADA, basics: { name: 'Grace' } }
  loads['resume-2'].resolve({ content: second, photoId: 'p2' })
  await waitFor(() => h.values === second)
  loads['resume-1'].resolve({ content: ADA, photoId: 'p1' })
  await flush()
  assert.equal(h.values, second)
  assert.equal(h.photosSet.at(-1), '/api/resumes/resume-2/photo?v=p2')
})

test('a template without a photo neither loads nor reports it', async () => {
  const h = formHarness()
  h.setPhoto('photo-1')
  void h.generate({ ...ADA, selectedTemplate: 1 })
  await waitFor(() => h.calls.length === 1)
  assert.equal(h.photoRequests.length, 0)
})

test('the photo request has a time limit', async () => {
  const h = formHarness()
  h.setPhoto('photo-1')
  void h.generate(ADA)
  await waitFor(() => h.photoRequests.length === 1)
  assert.equal(h.photoTimers[0].delay, 20_000)
  h.photoTimers[0].run()
  await waitFor(() => h.messages.length === 1)
})

test('a photo that is no longer needed does not hold up the next preview', async () => {
  const changes = {
    replaced: (h) => h.setPhoto('photo-2'),
    removed: (h) => h.setPhoto(null),
    'on another template': () => ({ ...ADA, selectedTemplate: 1 })
  }
  for (const [name, change] of Object.entries(changes)) {
    const h = formHarness()
    h.setPhoto('photo-1')
    void h.generate(ADA)
    await waitFor(() => h.photoRequests.length === 1)
    const payload = change(h) ?? ADA
    const second = h.generate(payload)
    if (name === 'replaced') {
      await waitFor(() => h.photoRequests.length === 2)
      h.photoRequests[1].resolve(new Response('photo'))
    }
    // The first photo request never answered.
    await finish(h, 0, 'blob:next')
    await second
    assert.equal(h.resume.url, 'blob:next', name)
    assert.equal(h.resume.isLoading, false, name)
    // Nor does it report a failure that no longer matters.
    failPhoto(h)
    await flush()
    assert.deepEqual(h.messages, [], name)
  }
})

test('opening another resume drops the photo still loading for the last', async () => {
  const saved = { content: ADA, photoId: 'p1' }
  const h = formHarness(saved)
  h.visit('resume-1')
  await waitFor(() => h.photoRequests.length === 1)
  saved.photoId = null
  h.visit('resume-2')
  await finish(h, 0, 'blob:second')
  await waitFor(() => h.resume.url === 'blob:second')

  // Dropped is not failed, so opening it again loads the photo at once.
  saved.photoId = 'p1'
  h.visit('resume-1')
  await waitFor(() => h.photoRequests.length === 2)
  assert.deepEqual(h.messages, [])
})

test('other failures still show an error, with or without a photo', async () => {
  for (const photo of [null, 'photo-1']) {
    const h = formHarness()
    h.setPhoto(photo)
    const render = h.generate(ADA)
    if (photo) await finishPhoto(h)
    await waitFor(() => h.calls.length === 1)
    h.calls[0].reject(new Error('Expected: missing font'))
    await render
    assert.equal(h.calls.length, 1)
    assert.equal(h.resume.isError, true)
    assert.deepEqual(h.messages, [])
  }
})

test('a build that waited for a photo does not replace a newer one', async () => {
  for (const next of ['edit', 'other resume']) {
    const h = formHarness()
    const stop = h.startOwner()
    h.setPhoto('photo-1')
    const old = h.generate(ADA)
    await waitFor(() => h.photoRequests.length === 1)
    h.setPhoto(null)
    if (next === 'other resume') {
      stop()
      h.open('resume-2')
    }
    const newer = h.generate({ ...ADA, basics: { name: 'Grace' } })
    await waitFor(() => h.calls.length === 1)
    h.photoRequests[0].resolve(new Response('photo'))
    await flush()
    assert.equal(h.calls.length, 1, next)
    h.calls[0].resolve('blob:newer')
    await Promise.all([old, newer])
    assert.equal(h.resume.url, 'blob:newer', next)
  }
})

test('the preview shows it is busy while the newest build waits for its photo', async () => {
  const h = formHarness()
  const first = h.generate({ ...ADA, basics: { name: 'Grace' } })
  await waitFor(() => h.calls.length === 1)
  h.setPhoto('photo-1')
  const second = h.generate(ADA)
  h.calls[0].resolve('blob:first')
  await first
  assert.equal(h.resume.isLoading, true)
  await finishPhoto(h)
  await finish(h, 1, 'blob:second')
  await second
  assert.equal(h.resume.isLoading, false)
})
