/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { describe, test } = require('node:test')
const {
  assertOwned,
  assertRoutesUseService,
  harness,
  tagDoc
} = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

describe('tags', () => {
  test('queries stay inside the user, including resume rewrites', async () => {
    const { tags, Tag, Resume, db } = harness()
    Tag.queue('find', [{ name: 'Work' }])
    assert.deepEqual(await tags.listTags('user-1'), [{ name: 'Work' }])
    assertOwned(Tag.calls)

    Tag.calls.length = 0
    await tags.createTag('user-1', { name: 'Work', color: 'blue' })
    assert.deepEqual(Tag.calls[0].doc, {
      userId: 'user-1',
      name: 'Work',
      color: 'blue'
    })

    const tag = tagDoc()
    Tag.queue('findOne', tag)
    assert.equal(await tags.updateTag('user-1', 'id-1', { name: 'New' }), tag)
    assert.equal(tag.name, 'New')
    assert.equal(tag.saves[0].session, db.sessions[0])
    assert.deepEqual(Resume.calls[0].filter, { userId: 'user-1', tags: 'Old' })
    assert.deepEqual(Resume.calls[0].update, { $set: { 'tags.$': 'New' } })
    assert.deepEqual(db.sessions[0].events, ['start', 'commit', 'end'])

    Resume.calls.length = 0
    Tag.queue('findOneAndDelete', { name: 'New' })
    assert.equal(await tags.deleteTag('user-1', 'id-1'), true)
    assert.deepEqual(Tag.calls.at(-1).filter, { _id: 'id-1', userId: 'user-1' })
    assert.deepEqual(Resume.calls[0].filter, { userId: 'user-1' })
    assert.deepEqual(Resume.calls[0].update, { $pull: { tags: 'New' } })
    assert.equal(Tag.calls.at(-1).options.session, db.sessions[1])
    assert.equal(Resume.calls[0].options.session, db.sessions[1])
  })

  test('a missing tag is not a transaction, and a failed write aborts', async () => {
    const { tags, Tag, Resume, db } = harness()
    assert.equal(await tags.updateTag('user-1', 'id-1', { name: 'New' }), null)
    assert.equal(db.sessions.length, 0)
    assertOwned(Tag.calls)

    const tag = tagDoc()
    tag.save = async () => {
      throw new Error('boom')
    }
    Tag.queue('findOne', tag)
    await assert.rejects(
      tags.updateTag('user-1', 'id-1', { color: 'blue' }),
      /boom/
    )
    assert.equal(Resume.calls.length, 0)
    assert.deepEqual(db.sessions[0].events, ['start', 'abort', 'end'])
  })

  test('deleteTag returns false and leaves resumes alone when nothing matched', async () => {
    const { tags, Tag, Resume, db } = harness()
    assert.equal(await tags.deleteTag('user-1', 'missing'), false)
    assert.equal(Resume.calls.length, 0)
    assert.deepEqual(db.sessions[0].events, ['start', 'abort', 'end'])
    assertOwned(Tag.calls)
  })

  test('renaming a tag to the same string does not rewrite resumes', async () => {
    const { tags, Tag, Resume } = harness()
    Tag.queue('findOne', tagDoc({ name: 'Old' }))
    await tags.updateTag('user-1', 'id-1', { name: 'Old', color: 'green' })
    assert.equal(Resume.calls.length, 0)
  })
})

test('tags routes delegate to the service', () => {
  assertRoutesUseService('tags')
})
