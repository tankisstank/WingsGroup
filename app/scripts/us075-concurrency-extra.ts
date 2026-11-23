import assert from 'node:assert/strict'

export async function proveAdditionalWriters(options: any) {
  const { fixture, payload, authoring, report, request, state, publish, read, update, barrierFor, barriers, bounded, blocked } = options
  const { product, sideProduct, secondProduct, wrapperID, prefix } = fixture

  const scopeKey = 'original-and-new-site'
  const scopeBarrier = barrierFor(scopeKey, 'tour-products', secondProduct.id)
  const scopeMove = update('tour-products', secondProduct.id, { site: fixture.sites['wing-side'] }, await request(scopeKey))
  await bounded(scopeBarrier.entered.promise, scopeKey)
  const oldSiteReq = await request()
  const newSiteReq = await request()
  const oldSiteEdit = update('tour-products', product.id, { summary: `${prefix}-old-site-edit` }, oldSiteReq)
  const newSiteEdit = update('tour-products', sideProduct.id, { summary: `${prefix}-new-site-edit` }, newSiteReq)
  await Promise.all([blocked(oldSiteReq), blocked(newSiteReq)])
  scopeBarrier.release.resolve()
  await Promise.all([scopeMove, oldSiteEdit, newSiteEdit])
  assert.equal((await read('tour-products', product.id, true)).summary, `${prefix}-old-site-edit`)
  assert.equal((await read('tour-products', sideProduct.id, true)).summary, `${prefix}-new-site-edit`)
  await update('tour-products', secondProduct.id, { site: fixture.sites['wings-go'] }, await request())
  report.gates.push({ name: scopeKey, pass: true, oldAndNewScopesBlocked: true })
  barriers.delete(scopeKey)

  for (const [collection, document] of [['tour-departures', fixture.departure], ['departure-variants', fixture.variant]]) {
    const key = `${collection}-relation-reassignment`
    const barrier = barrierFor(key, collection, document.id)
    const moved = update(collection, document.id, { tourProduct: secondProduct.id }, await request(key))
    await bounded(barrier.entered.promise, key)
    const oldProductReq = await request()
    const newProductReq = await request()
    const oldProductEdit = update('tour-products', product.id, { summary: `${key}-old` }, oldProductReq)
    const newProductEdit = update('tour-products', secondProduct.id, { summary: `${key}-new` }, newProductReq)
    await Promise.all([blocked(oldProductReq), blocked(newProductReq)])
    barrier.release.resolve()
    await Promise.all([moved, oldProductEdit, newProductEdit])
    assert.equal(Number((await read(collection, document.id, true)).tourProduct), Number(secondProduct.id))
    await update(collection, document.id, { tourProduct: product.id }, await request())
    report.gates.push({ name: key, pass: true, oldAndNewProductsBlocked: true })
    barriers.delete(key)
  }

  const provisioned = await authoring.provisionAuthoring({ id: secondProduct.id, locale: 'vi', payload, req: await request() })
  const otherWrapperID = provisioned.wrapper.id
  fixture.manifest.owned.push({ collection: 'pages', id: otherWrapperID })
  await fixture.save()
  assert.equal(Number((await read('tour-products', product.id, false)).wrapperPage), Number(wrapperID))
  await update('tour-products', product.id, { wrapperPage: otherWrapperID }, await request())
  const wrapperKey = 'draft-and-published-wrapper-associations'
  const wrapperBarrier = barrierFor(wrapperKey, 'tour-products', product.id)
  const heldProduct = update('tour-products', product.id, { summary: `${prefix}-wrapper-lock` }, await request(wrapperKey))
  await bounded(wrapperBarrier.entered.promise, wrapperKey)
  const oldWrapperReq = await request()
  const newWrapperReq = await request()
  const oldWrapperEdit = update('pages', wrapperID, { title: `${prefix}-old-wrapper-edited` }, oldWrapperReq)
  const newWrapperEdit = update('pages', otherWrapperID, { title: `${prefix}-new-wrapper-edited` }, newWrapperReq)
  await Promise.all([blocked(oldWrapperReq), blocked(newWrapperReq)])
  wrapperBarrier.release.resolve()
  await Promise.all([heldProduct, oldWrapperEdit, newWrapperEdit])
  await update('tour-products', product.id, { wrapperPage: wrapperID }, await request())
  report.gates.push({ name: wrapperKey, pass: true, bothAssociationsBlocked: true })
  barriers.delete(wrapperKey)

  const restoreMarker = `${prefix}-restore-candidate`
  await update('tour-products', product.id, { title: restoreMarker }, await request())
  const version = (await payload.findVersions({ collection: 'tour-products', depth: 0, locale: 'vi',
    where: { parent: { equals: product.id } }, sort: '-updatedAt', limit: 1 })).docs[0]
  assert.equal(version.version.title, restoreMarker)
  const publicationMarker = `${prefix}-published-before-restore`
  await update('tour-products', product.id, { title: publicationMarker }, await request())
  const restoreKey = 'restoreVersion-after-publication'
  const restoreBarrier = barrierFor(restoreKey, 'pages', wrapperID)
  const publication = publish((await state()).revision, await request(restoreKey))
  await bounded(restoreBarrier.entered.promise, restoreKey)
  const restoreReq = await request()
  const { restoreVersionOperation } = await import('payload')
  // Payload's local restoreVersion omits draft; use the operation called by its REST draft restore endpoint.
  const restored = restoreVersionOperation({ collection: payload.collections['tour-products'], id: version.id, draft: true,
    req: restoreReq, overrideAccess: false })
  await blocked(restoreReq)
  restoreBarrier.release.resolve()
  await publication
  await restored
  assert.equal((await read('tour-products', product.id, false)).title, publicationMarker)
  assert.equal((await read('tour-products', product.id, true)).title, restoreMarker)
  report.gates.push({ name: restoreKey, pass: true, restoredDraftRetained: true, publishedSnapshotRetained: true })
  barriers.delete(restoreKey)

  const beforeNoTransaction = await read('tour-products', product.id, true)
  await assert.rejects(payload.update({ collection: 'tour-products', id: product.id, draft: true,
    disableTransaction: true, req: await request(), context: { disableRevalidate: true },
    data: { title: 'Must not persist without a transaction' } }), (error: any) => error.status === 503)
  assert.equal((await read('tour-products', product.id, true)).updatedAt, beforeNoTransaction.updatedAt)
  assert.equal((await read('tour-products', product.id, true)).title, beforeNoTransaction.title)
  report.gates.push({ name: 'disabled-transaction-failclosed', pass: true, status: 503, draftUnchanged: true })

  const spare = await payload.create({ collection: 'tour-departures', draft: true, req: await request(),
    context: { disableRevalidate: true }, data: {
      site: fixture.sites['wings-go'], tourProduct: product.id,
      departureDate: '2027-07-17T00:00:00.000Z', departureCity: `${prefix}-delete-own`,
      currency: 'VND', priceFrom: 14000000, availabilityStatus: 'open', _status: 'draft',
    } })
  fixture.manifest.owned.push({ collection: 'tour-departures', id: spare.id })
  await fixture.save()
  const deleteKey = 'delete-after-publication'
  const deleteBarrier = barrierFor(deleteKey, 'pages', wrapperID)
  const publicationBeforeDelete = publish((await state()).revision, await request(deleteKey))
  await bounded(deleteBarrier.entered.promise, deleteKey)
  const deleteReq = await request()
  const deleted = payload.delete({ collection: 'tour-departures', id: spare.id, req: deleteReq,
    overrideAccess: false, context: { disableRevalidate: true } })
  await blocked(deleteReq)
  deleteBarrier.release.resolve()
  await publicationBeforeDelete
  await deleted
  await assert.rejects(read('tour-departures', spare.id, true), (error: any) => error.status === 404)
  assert.equal((await read('tour-products', product.id, false)).title, restoreMarker)
  report.gates.push({ name: deleteKey, pass: true, deletionWaitedForPublication: true })
  barriers.delete(deleteKey)
}
