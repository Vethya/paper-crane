/* eslint-disable @typescript-eslint/no-require-imports -- Node test harness. */
const assert = require('node:assert/strict')
const { join } = require('node:path')
const { describe, test } = require('node:test')
const {
  assertOwned,
  assertRoutesUseService,
  defaultContent,
  harness,
  load,
  writer
} = require('./serviceHarness.cjs')
/* eslint-enable @typescript-eslint/no-require-imports */

describe('resumes', () => {
  test('every query includes userId, and list hides content', async () => {
    const { resumes, Resume, db } = harness()
    Resume.queue('find', [
      {
        title: 'A',
        content: {
          basics: { name: 'Ada', email: 'ada@example.com' },
          projects: [{ name: 'Engine', description: 'built the engine' }],
          selectedTemplate: 12
        }
      }
    ])
    assert.deepEqual(await resumes.listResumes('user-1'), [
      {
        title: 'A',
        preview: {
          template: 12,
          name: 'Ada',
          contact: 'ada@example.com',
          sections: [{ id: 'projects', heading: 'Projects', text: 'Engine' }]
        }
      }
    ])
    assert.equal(Resume.calls[0].projection.content, undefined)
    assert.equal(Resume.calls[0].projection['content.basics.name'], 1)
    assert.equal(Resume.calls[0].projection['content.projects.name'], 1)
    assert.equal(Resume.calls[0].projection['content.selectedTemplate'], 1)
    assert.equal(
      Resume.calls[0].projection['content.work.highlights'],
      undefined
    )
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

const RESUME_ID = '64b7f0c2a1b2c3d4e5f60718'
const content = { sections: ['work'] }
const writerFilter = {
  $or: [
    { 'contentWriter.id': { $ne: 'page-1' } },
    { 'contentWriter.revision': { $lt: 3 } }
  ]
}

test('updateResume bumps version and matches the caller base version', async () => {
  const { resumes, Resume } = harness()
  Resume.queue('findOneAndUpdate', { title: 'CV', version: 4 })
  const updated = await resumes.updateResume('user-1', 'id-1', {
    content,
    writer,
    baseVersion: 3
  })
  assert.deepEqual(updated, {
    status: 'ok',
    resume: { title: 'CV', version: 4 }
  })
  assert.deepEqual(Resume.calls[0].update.$inc, { version: 1 })
  assert.deepEqual(Resume.calls[0].update.$set, {
    content,
    contentWriter: writer
  })
  assert.deepEqual(Resume.calls[0].filter, {
    _id: 'id-1',
    userId: 'user-1',
    $and: [writerFilter, { version: 3 }]
  })
  assertOwned(Resume.calls)

  const titled = harness()
  titled.Resume.queue('findOneAndUpdate', { title: 'CV', version: 1 })
  await titled.resumes.updateResume('user-1', 'id-1', { title: 'CV' })
  assert.equal(titled.Resume.calls[0].update.$inc, undefined)
  assert.equal(titled.Resume.calls[0].filter.version, undefined)
  assert.equal(titled.Resume.calls[0].filter.$or, undefined)
  assert.equal(titled.Resume.calls[0].filter.$and, undefined)
})

test('version 0 also matches a resume with no version field', async () => {
  const { resumes, Resume } = harness()
  Resume.queue('findOneAndUpdate', { version: 1 })
  await resumes.updateResume('user-1', 'id-1', {
    content,
    writer,
    baseVersion: 0
  })
  assert.deepEqual(Resume.calls[0].filter, {
    _id: 'id-1',
    userId: 'user-1',
    $and: [
      writerFilter,
      { $or: [{ version: 0 }, { version: { $exists: false } }] }
    ]
  })
})

test('a miss is not_found, then same-page stale, then a version conflict', async () => {
  const input = { content, writer, baseVersion: 1 }

  const missing = harness()
  assert.deepEqual(
    await missing.resumes.updateResume('user-1', 'id-1', input),
    {
      status: 'not_found'
    }
  )
  assert.equal(missing.Resume.calls[1].op, 'findOne')
  assert.equal(
    missing.Resume.calls.some((call) => call.op === 'exists'),
    false
  )

  const stale = harness()
  stale.Resume.queue('findOne', {
    contentWriter: { id: 'page-1', revision: 4 },
    version: 9
  })
  assert.deepEqual(await stale.resumes.updateResume('user-1', 'id-1', input), {
    status: 'stale'
  })

  const conflict = harness()
  conflict.Resume.queue('findOne', {
    contentWriter: { id: 'page-2', revision: 4 },
    version: 9
  })
  assert.deepEqual(
    await conflict.resumes.updateResume('user-1', 'id-1', input),
    { status: 'conflict', version: 9 }
  )

  const unversioned = harness()
  unversioned.Resume.queue('findOne', { title: 'CV' })
  assert.deepEqual(
    await unversioned.resumes.updateResume('user-1', 'id-1', input),
    { status: 'conflict', version: 0 }
  )

  const raced = harness()
  raced.Resume.queue('findOne', {
    version: 1,
    contentWriter: { id: 'page-2', revision: 1 }
  })
  assert.deepEqual(await raced.resumes.updateResume('user-1', 'id-1', input), {
    status: 'not_found'
  })
})

test('updateResumeSection sets one content path and bumps version', async () => {
  const { resumes, Resume } = harness()
  const work = [{ company: 'Acme' }]
  Resume.queue('findOneAndUpdate', { title: 'CV', version: 2 })
  const updated = await resumes.updateResumeSection(
    'user-1',
    'id-1',
    'work',
    work
  )
  assert.deepEqual(updated, {
    status: 'ok',
    resume: { title: 'CV', version: 2 }
  })
  assert.deepEqual(Resume.calls[0].filter, { _id: 'id-1', userId: 'user-1' })
  assert.deepEqual(Resume.calls[0].update.$set, { 'content.work': work })
  assert.deepEqual(Resume.calls[0].update.$inc, { version: 1 })
  assert.equal(Resume.calls[0].options.select.content, 0)
  assertOwned(Resume.calls)

  const missing = harness()
  assert.deepEqual(
    await missing.resumes.updateResumeSection('user-1', 'id-1', 'basics', {
      name: 'Ada'
    }),
    { status: 'not_found' }
  )
  assert.deepEqual(missing.Resume.calls[0].update.$set, {
    'content.basics': { name: 'Ada' }
  })
  assert.deepEqual(missing.Resume.calls[0].update.$inc, { version: 1 })
  assertOwned(missing.Resume.calls)
})

test('updateResumeFields dots content keys and leaves version for metadata', async () => {
  const { resumes, Resume } = harness()
  Resume.queue('findOneAndUpdate', { title: 'CV', version: 4 })
  await resumes.updateResumeFields('user-1', 'id-1', {
    title: 'CV',
    tags: ['eng'],
    sections: ['profile', 'work'],
    selectedTemplate: 4,
    headings: { work: 'Jobs', skills: null }
  })
  // A null headings object is replaced first, so the dotted keys can be set.
  assert.deepEqual(Resume.calls[0], {
    op: 'updateOne',
    filter: { _id: 'id-1', userId: 'user-1', 'content.headings': null },
    update: { $set: { 'content.headings': {} } }
  })
  Resume.calls.shift()
  assert.deepEqual(Resume.calls[0].filter, { _id: 'id-1', userId: 'user-1' })
  assert.deepEqual(Resume.calls[0].update.$set, {
    title: 'CV',
    tags: ['eng'],
    'content.sections': ['profile', 'work'],
    'content.selectedTemplate': 4,
    'content.headings.work': 'Jobs',
    'content.headings.skills': null
  })
  assert.deepEqual(Resume.calls[0].update.$inc, { version: 1 })
  assertOwned(Resume.calls)

  const meta = harness()
  meta.Resume.queue('findOneAndUpdate', { title: 'CV' })
  await meta.resumes.updateResumeFields('user-1', 'id-1', {
    title: 'CV',
    tags: []
  })
  assert.deepEqual(meta.Resume.calls[0].update, {
    $set: { title: 'CV', tags: [] }
  })
  assert.equal(meta.Resume.calls[0].update.$inc, undefined)
})

test('duplicateResume copies tags and content into a new resume', async () => {
  const { resumes, Resume } = harness()
  const content = { sections: ['work'], basics: { name: 'Ada' } }
  Resume.queue('findOne', {
    title: 'CV',
    tags: ['eng'],
    templateId: '2',
    content
  })
  const copy = await resumes.duplicateResume('user-1', 'id-1')
  assert.deepEqual(copy, { _id: 'created', title: 'CV (copy)' })
  assert.deepEqual(Resume.calls[0].filter, { _id: 'id-1', userId: 'user-1' })
  assert.deepEqual(Resume.calls[1].doc, {
    userId: 'user-1',
    title: 'CV (copy)',
    tags: ['eng'],
    templateId: '2',
    content
  })
  assertOwned(Resume.calls)

  const named = harness()
  named.Resume.queue('findOne', {
    title: 'CV',
    tags: [],
    templateId: '1',
    content
  })
  const custom = await named.resumes.duplicateResume('user-1', 'id-1', 'Alias')
  assert.equal(custom.title, 'Alias')
  assert.equal(named.Resume.calls[1].doc.title, 'Alias')

  const missing = harness()
  assert.equal(await missing.resumes.duplicateResume('user-1', 'gone'), null)
  assert.equal(
    missing.Resume.calls.some((call) => call.op === 'create'),
    false
  )
  assertOwned(missing.Resume.calls)
})

test('new resumes default version to 0', () => {
  const { Resume } = load(join(__dirname, '../src/db/models/resume.ts'), {})
  assert.equal(Resume.schema.path('version').options.default, 0)
})

test("getResumeVersion reads only the version of the user's resume", async () => {
  const { resumes, Resume } = harness()
  Resume.queue('findOne', { version: 4 })
  assert.equal(await resumes.getResumeVersion('user-1', 'id-1'), 4)
  assert.deepEqual(Resume.calls[0].filter, { _id: 'id-1', userId: 'user-1' })
  assert.deepEqual(Resume.calls[0].projection, { version: 1 })

  const missing = harness()
  assert.equal(await missing.resumes.getResumeVersion('user-1', 'gone'), null)

  // Resumes saved before versions existed count as version 0.
  const legacy = harness()
  legacy.Resume.queue('findOne', {})
  assert.equal(await legacy.resumes.getResumeVersion('user-1', 'id-1'), 0)
})

test('PATCH maps a version conflict to 409', async () => {
  let received
  const { PATCH } = load(
    join(__dirname, '../src/app/api/resumes/[id]/route.ts'),
    {
      '@/lib/auth': {
        auth: {
          api: { getSession: async () => ({ user: { id: 'user-1' } }) }
        }
      },
      '@/lib/services/resumes': {
        updateResume: async (_userId, _id, input) => {
          received = input
          return { status: 'conflict', version: 4 }
        }
      }
    }
  )
  const response = await PATCH(
    new Request(`http://localhost/api/resumes/${RESUME_ID}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'CV', baseVersion: 3 })
    }),
    { params: Promise.resolve({ id: RESUME_ID }) }
  )
  assert.equal(response.status, 409)
  assert.deepEqual(await response.json(), { conflict: true, version: 4 })
  assert.equal(received.baseVersion, 3)
})

test('addComponentToResume appends a copy and bumps version', async () => {
  const { resumes, Resume, ResumeComponent } = harness()
  const content = { company: 'Acme', highlights: ['Shipped it'] }
  ResumeComponent.queue('findOne', { type: 'work', content })
  Resume.queue('findOneAndUpdate', { version: 4 })
  assert.deepEqual(
    await resumes.addComponentToResume('user-1', 'resume-1', 'comp-1'),
    { status: 'ok', type: 'work', version: 4 }
  )
  // A null section is replaced with [] first, so $push can add to it.
  assert.deepEqual(Resume.calls[0], {
    op: 'updateOne',
    filter: { _id: 'resume-1', userId: 'user-1', 'content.work': null },
    update: { $set: { 'content.work': [] } }
  })
  assert.deepEqual(ResumeComponent.calls[0].filter, {
    _id: 'comp-1',
    userId: 'user-1'
  })
  assert.deepEqual(Resume.calls[1].filter, {
    _id: 'resume-1',
    userId: 'user-1'
  })
  const pushed = Resume.calls[1].update.$push['content.work']
  assert.deepEqual(pushed, content)
  assert.notEqual(pushed, content)
  assert.notEqual(pushed.highlights, content.highlights)
  assert.deepEqual(Resume.calls[1].update.$inc, { version: 1 })
  assert.equal(Resume.calls[1].update.$set, undefined)
  assert.equal(Resume.calls[1].options.new, true)
  assert.equal(Resume.calls[1].options.select.content, 0)
})

test('addComponentToResume inserts at $position, and a miss does not write', async () => {
  const missingComponent = harness()
  assert.deepEqual(
    await missingComponent.resumes.addComponentToResume(
      'user-1',
      'resume-1',
      'comp-1',
      0
    ),
    { status: 'component_not_found' }
  )
  assert.equal(missingComponent.Resume.calls.length, 0)
  assert.equal(
    missingComponent.ResumeComponent.calls[0].filter.userId,
    'user-1'
  )

  const badType = harness()
  badType.ResumeComponent.queue('findOne', { type: 'profile', content: {} })
  assert.deepEqual(
    await badType.resumes.addComponentToResume('user-1', 'resume-1', 'comp-1'),
    { status: 'invalid_type' }
  )
  assert.equal(badType.Resume.calls.length, 0)

  const insert = harness()
  const content = { institution: 'MIT' }
  insert.ResumeComponent.queue('findOne', { type: 'education', content })
  insert.Resume.queue('findOneAndUpdate', { version: 2 })
  assert.deepEqual(
    await insert.resumes.addComponentToResume(
      'user-1',
      'resume-1',
      'comp-1',
      0
    ),
    { status: 'ok', type: 'education', version: 2 }
  )
  assert.deepEqual(insert.Resume.calls[1].filter, {
    _id: 'resume-1',
    userId: 'user-1'
  })
  assert.deepEqual(insert.Resume.calls[1].update, {
    $push: { 'content.education': { $each: [content], $position: 0 } },
    $inc: { version: 1 }
  })
  assert.notEqual(
    insert.Resume.calls[1].update.$push['content.education'].$each[0],
    content
  )

  const missingResume = harness()
  missingResume.ResumeComponent.queue('findOne', {
    type: 'work',
    content: { company: 'Acme' }
  })
  assert.deepEqual(
    await missingResume.resumes.addComponentToResume(
      'user-1',
      'resume-1',
      'comp-1',
      2
    ),
    { status: 'resume_not_found' }
  )
  assert.deepEqual(missingResume.Resume.calls[1].filter, {
    _id: 'resume-1',
    userId: 'user-1'
  })
  assert.equal(
    missingResume.Resume.calls[1].update.$push['content.work'].$position,
    2
  )
  assert.deepEqual(missingResume.Resume.calls[1].update.$inc, { version: 1 })
})
