import assert from 'node:assert/strict'

export async function provePublicationOutcomes(options: any) {
  const { fixture, payload, authoring, report, request, state, read, update, publish } = options
  const snapshot = async () => {
    const records = []
    for (const [collection, id] of [['tour-products', fixture.product.id], ['pages', fixture.wrapperID],
      ['tour-departures', fixture.departure.id]] as const) {
      const versions = await payload.findVersions({ collection, where: { parent: { equals: id } }, limit: 1 })
      records.push({ collection, published: await read(collection, id, false),
        draft: await read(collection, id, true), versionCount: versions.totalDocs })
    }
    const redirects = await payload.find({ collection: 'redirects', limit: 0, pagination: false,
      where: { from: { contains: fixture.prefix } } })
    return { records, redirects: redirects.docs }
  }
  const rejectWithoutWrites = async (name: string, readiness: any, locale = 'vi', departureIDs = [String(fixture.departure.id)]) => {
    const before = await snapshot()
    const req = await authoring.createAuthoringRequest(payload, fixture.editor, locale)
    await assert.rejects(authoring.publishAuthoring({ id: fixture.product.id, locale, payload, req,
      revision: readiness.revision, departureIDs }), (error: any) =>
      error.status === 409 && error.code === (departureIDs.length ? 'not_ready' : 'departure_required'))
    assert.deepEqual(await snapshot(), before)
    assert.ok(!req.transactionID)
    report.gates.push({ name, pass: true, rejectedBeforeWrites: true, snapshotsAndVersionCountsUnchanged: true })
  }

  const originalProduct = await read('tour-products', fixture.product.id, true)
  await update('tour-products', fixture.product.id, { heroMedia: null, gallery: [] }, await request())
  const missingHero = await state()
  assert.ok(missingHero.issues.some((issue: any) => issue.code === 'missing_hero_media'))
  await rejectWithoutWrites('readiness-missing-hero', missingHero)
  await update('tour-products', fixture.product.id, { heroMedia: originalProduct.heroMedia,
    gallery: originalProduct.gallery }, await request())

  const second = await read('tour-products', fixture.secondProduct.id, true)
  await update('tour-products', fixture.secondProduct.id, { wrapperPage: fixture.wrapperID }, await request())
  const shared = await state()
  assert.equal(shared.wrapper.health, 'shared')
  await rejectWithoutWrites('readiness-shared-wrapper', shared)
  await update('tour-products', fixture.secondProduct.id, { wrapperPage: second.wrapperPage || null }, await request())

  const english = await authoring.buildAuthoringState({ id: fixture.product.id, locale: 'en', payload,
    req: await authoring.createAuthoringRequest(payload, fixture.editor, 'en') })
  assert.ok(english.issues.some((issue: any) => issue.code === 'missing_title'))
  await rejectWithoutWrites('readiness-missing-localized-title', english, 'en')
  await rejectWithoutWrites('readiness-empty-departures', await state(), 'vi', [])

  const originalCommit = payload.db.commitTransaction.bind(payload.db)
  const originalFind = payload.findByID.bind(payload)
  let committed = false
  let injectedReads = 0
  const req = await request()
  payload.db.commitTransaction = async (transactionID: any) => {
    const isPublication = String(transactionID) === String(req.transactionID)
    const result = await originalCommit(transactionID)
    if (isPublication) committed = true
    return result
  }
  payload.findByID = async (args: any) => {
    if (committed && args.collection === 'tour-products' && Number(args.id) === Number(fixture.product.id)) {
      injectedReads++
      throw new Error('US075 own postcommit readiness read fault')
    }
    return originalFind(args)
  }
  let result: any
  try {
    result = await publish((await state()).revision, req)
  } finally {
    payload.db.commitTransaction = originalCommit
    payload.findByID = originalFind
  }
  assert.ok(committed && injectedReads === 1)
  assert.equal(result.committed, true)
  assert.equal(result.stateRefreshFailed, true)
  assert.equal(result.refreshRetry, 'GET')
  assert.equal(result.canPublish, false)
  assert.equal(result.product.status, 'published')
  assert.equal(result.wrapper.status, 'published')
  assert.ok(result.issues.some((issue: any) => issue.code === 'refresh_required'))
  assert.equal((await read('tour-products', fixture.product.id, false))._status, 'published')
  report.gates.push({ name: 'postcommit-read-failure-truthful-response', pass: true,
    committedInRealPG: true, injectedReadFailures: injectedReads, staleControlsDisabled: true })

  const publishedBefore = await read('tour-products', fixture.product.id, false)
  await update('tour-products', fixture.product.id, { slug: `${fixture.prefix}-postcommit-redirect` }, await request())
  const provisioned = await authoring.provisionAuthoring({ id: fixture.product.id, locale: 'vi', payload, req: await request() })
  fixture.wrapperID = provisioned.wrapper.id
  fixture.manifest.owned.push({ collection: 'pages', id: fixture.wrapperID })
  await fixture.save()
  const redirectResult = await publish((await state()).revision, await request())
  const redirect = await payload.find({ collection: 'redirects', limit: 2,
    where: { from: { equals: `/tour/${publishedBefore.slug}` } } })
  assert.equal(redirect.docs.length, 1)
  assert.equal(redirect.docs[0].to.url, `/tour/${fixture.prefix}-postcommit-redirect`)
  fixture.manifest.owned.push({ collection: 'redirects', id: redirect.docs[0].id })
  await fixture.save()
  assert.equal(redirectResult.committed, true)
  assert.equal(redirectResult.refreshFailed, true)
  assert.equal(redirectResult.refreshRetry, 'GET')
  assert.equal((await read('tour-products', fixture.product.id, false)).slug, `${fixture.prefix}-postcommit-redirect`)
  report.gates.push({ name: 'postcommit-tag-failure-truthful-response', pass: true,
    actualNextCacheUnavailableOutsideRequest: true, redirectAndPublicationCommitted: true })
}
