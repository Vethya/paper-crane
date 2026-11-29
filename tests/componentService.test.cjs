/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { describe, test } = require('node:test')
const {
  assertOwned,
  assertRoutesUseService,
  harness,
  loadSource
} = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

describe('components', () => {
  const parts = loadSource('src/lib/resumeComponents.ts')
  const content = { company: 'Acme' }
  const fingerprint = parts.getComponentFingerprint('work', content)

  test('list filters by user and type, and a bad type never queries', async () => {
    const { components, ResumeComponent, db } = harness()
    assert.deepEqual(await components.listComponents('user-1', 'nope'), {
      status: 'invalid_type'
    })
    assert.equal(db.connects, 1)
    assert.equal(ResumeComponent.calls.length, 0)

    ResumeComponent.queue('find', [{ type: 'work' }])
    const listed = await components.listComponents('user-1', 'work')
    assert.equal(listed.status, 'ok')
    assert.deepEqual(ResumeComponent.calls[0].filter, {
      userId: 'user-1',
      type: 'work'
    })
    assert.deepEqual(ResumeComponent.calls[0].sort, { updatedAt: -1 })

    ResumeComponent.calls.length = 0
    await components.listComponents('user-1', null)
    assert.deepEqual(ResumeComponent.calls[0].filter, { userId: 'user-1' })
  })

  test('create validates before connecting and rejects duplicates', async () => {
    const { components, ResumeComponent, db } = harness()
    assert.deepEqual(
      await components.createComponent('user-1', { type: 'nope', content }),
      { status: 'invalid_type' }
    )
    const invalid = await components.createComponent('user-1', {
      type: 'work',
      content: {}
    })
    assert.deepEqual(invalid, {
      status: 'invalid_content',
      error: 'Work Experience requires Company name'
    })
    assert.equal(db.connects, 0)

    ResumeComponent.queue('findOne', { _id: 'dup' })
    assert.deepEqual(
      await components.createComponent('user-1', { type: 'work', content }),
      { status: 'duplicate', duplicateId: 'dup' }
    )
    assert.deepEqual(ResumeComponent.calls[0].filter, {
      userId: 'user-1',
      fingerprint
    })
    assert.equal(
      ResumeComponent.calls.some((call) => call.op === 'create'),
      false
    )

    ResumeComponent.calls.length = 0
    const created = await components.createComponent('user-1', {
      type: 'work',
      content
    })
    assert.equal(created.status, 'created')
    assert.equal(created.component.fingerprint, fingerprint)
    assertOwned(ResumeComponent.calls.filter((call) => call.op === 'create'))
  })

  test('update keeps the type, skips duplicates of itself, and saves', async () => {
    const { components, ResumeComponent } = harness()
    assert.deepEqual(
      await components.updateComponent('user-1', 'id-1', {
        type: 'work',
        content
      }),
      { status: 'not_found' }
    )
    assertOwned(ResumeComponent.calls)

    const locked = harness()
    locked.ResumeComponent.queue('findOne', {
      type: 'work',
      content,
      async save() {}
    })
    assert.deepEqual(
      await locked.components.updateComponent('user-1', 'id-1', {
        type: 'skills',
        content: { name: 'TS' }
      }),
      { status: 'type_locked' }
    )
    assert.equal(locked.ResumeComponent.calls.length, 1)

    const duplicate = harness()
    const current = {
      type: 'work',
      content: { company: 'Old' },
      fingerprint: 'old',
      saved: false,
      async save() {
        current.saved = true
      }
    }
    duplicate.ResumeComponent.queue('findOne', current)
    duplicate.ResumeComponent.queue('findOne', { _id: 'dup' })
    assert.deepEqual(
      await duplicate.components.updateComponent('user-1', 'id-1', {
        content
      }),
      { status: 'duplicate', duplicateId: 'dup' }
    )
    assert.equal(current.saved, false)
    assert.deepEqual(duplicate.ResumeComponent.calls[1].filter, {
      _id: { $ne: 'id-1' },
      userId: 'user-1',
      fingerprint
    })

    const saved = harness()
    const doc = {
      type: 'work',
      content: { company: 'Old' },
      fingerprint: 'old',
      async save() {}
    }
    saved.ResumeComponent.queue('findOne', doc)
    const result = await saved.components.updateComponent('user-1', 'id-1', {
      type: 'work',
      content
    })
    assert.equal(result.status, 'ok')
    assert.equal(result.component, doc)
    assert.deepEqual(doc.content, content)
    assert.equal(doc.fingerprint, fingerprint)
    assertOwned(saved.ResumeComponent.calls)
  })

  test('deleteComponent returns false when nothing matched', async () => {
    const { components, ResumeComponent } = harness()
    assert.equal(await components.deleteComponent('user-1', 'missing'), false)
    assert.deepEqual(ResumeComponent.calls[0].filter, {
      _id: 'missing',
      userId: 'user-1'
    })
  })

  test('getComponent reads one component for this user', async () => {
    const { components, ResumeComponent } = harness()
    assert.equal(await components.getComponent('user-1', 'missing'), null)
    assert.deepEqual(ResumeComponent.calls[0].filter, {
      _id: 'missing',
      userId: 'user-1'
    })

    ResumeComponent.queue('findOne', { type: 'work' })
    assert.deepEqual(await components.getComponent('user-1', 'id-1'), {
      type: 'work'
    })
    assert.deepEqual(ResumeComponent.calls[1].filter, {
      _id: 'id-1',
      userId: 'user-1'
    })
  })
})

test('components routes delegate to the service', () => {
  assertRoutesUseService('components')
})
