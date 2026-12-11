/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { describe, test } = require('node:test')
const {
  assertOwned,
  assertRoutesUseService,
  defaultContent,
  harness,
  writer
} = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

describe('resumes', () => {
  test('every query includes userId, and list hides content', async () => {
    const { resumes, Resume, db } = harness()
    Resume.queue('find', [{ title: 'A' }])
    assert.deepEqual(await resumes.listResumes('user-1'), [{ title: 'A' }])
    assert.equal(Resume.calls[0].projection.content, 0)
    assert.deepEqual(Resume.calls[0].sort, { updatedAt: -1 })
    assertOwned(Resume.calls)
    assert.equal(db.connects, 1)

    Resume.calls.length = 0
    Resume.queue('findOne', { title: 'A', content: { sections: [] } })
    const loaded = await resumes.getResume('user-1', 'id-1')
    assert.equal(loaded.title, 'A')
    assert.deepEqual(Resume.calls[0].filter, { _id: 'id-1', userId: 'user-1' })

    Resume.calls.length = 0
    const created = await resumes.createResume('user-1', { title: 'CV' })
    assert.deepEqual(created, { _id: 'created', title: 'CV' })
    assert.equal(Resume.calls[0].doc.templateId, '1')
    assert.deepEqual(Resume.calls[0].doc.content, defaultContent)
    assertOwned(Resume.calls)

    Resume.calls.length = 0
    Resume.queue('findOneAndUpdate', { title: 'Renamed' })
    const updated = await resumes.updateResume('user-1', 'id-1', {
      title: 'Renamed'
    })
    assert.deepEqual(updated, { status: 'ok', resume: { title: 'Renamed' } })
    assert.deepEqual(Resume.calls[0].update.$set, { title: 'Renamed' })
    assert.equal(Resume.calls[0].options.select.content, 0)
    assertOwned(Resume.calls)

    Resume.calls.length = 0
    Resume.queue('findOneAndDelete', { _id: 'id-1' })
    assert.equal(await resumes.deleteResume('user-1', 'id-1'), true)
    assert.deepEqual(Resume.calls[0].filter, { _id: 'id-1', userId: 'user-1' })
  })

  test('create keeps supplied content', async () => {
    const { resumes, Resume } = harness()
    const content = { ...defaultContent, selectedTemplate: 4 }
    await resumes.createResume('user-1', { title: 'CV', content })
    assert.equal(Resume.calls[0].doc.content, content)
  })

  test('updateResume reports stale only when a newer save from that page won', async () => {
    const { resumes, Resume } = harness()
    const content = { sections: ['work'] }
    Resume.queue('exists', { _id: 'id-1' })
    assert.deepEqual(
      await resumes.updateResume('user-1', 'id-1', { content, writer }),
      { status: 'stale' }
    )
    assert.deepEqual(Resume.calls[0].filter, {
      _id: 'id-1',
      userId: 'user-1',
      $or: [
        { 'contentWriter.id': { $ne: 'page-1' } },
        { 'contentWriter.revision': { $lt: 3 } }
      ]
    })
    assert.deepEqual(Resume.calls[0].update.$set, {
      content,
      contentWriter: writer
    })
    assert.deepEqual(Resume.calls[1].filter, { _id: 'id-1', userId: 'user-1' })
    assert.equal(Resume.calls[1].op, 'exists')

    const missing = harness()
    assert.deepEqual(
      await missing.resumes.updateResume('user-1', 'id-1', { content, writer }),
      { status: 'not_found' }
    )
    assert.equal(
      missing.Resume.calls.some((call) => call.op === 'exists'),
      true
    )

    const unversioned = harness()
    assert.deepEqual(
      await unversioned.resumes.updateResume('user-1', 'id-1', {
        title: 'CV',
        writer
      }),
      { status: 'not_found' }
    )
    assert.equal(unversioned.Resume.calls[0].filter.$or, undefined)
    assert.equal(
      unversioned.Resume.calls.some((call) => call.op === 'exists'),
      false
    )
  })

  test('deleteResume returns false when nothing matched', async () => {
    const { resumes, Resume } = harness()
    assert.equal(await resumes.deleteResume('user-1', 'missing'), false)
    assertOwned(Resume.calls)
  })
})

test('resumes routes delegate to the service', () => {
  assertRoutesUseService('resumes')
})
