import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

export async function proveDeletePermissions(options: any) {
  const { fixture, payload, report, request, read } = options
  const { createLayoutPresetData } = await import('../src/utilities/layoutPresets')
  const create = async (collection: string, data: any) => {
    const document = await payload.create({ collection, data, draft: true, req: await request(),
      overrideAccess: true, context: { disableRevalidate: true } })
    fixture.manifest.owned.push({ collection, id: document.id })
    await fixture.save()
    return document
  }
  const manager = await create('users', {
    name: `${fixture.prefix}-delete-manager`, email: `${fixture.prefix}-delete-manager@example.invalid`,
    password: randomUUID(), role: 'site-manager', sites: [fixture.sites['wings-go']],
  })
  const mediaID = fixture.manifest.owned.find((item: any) => item.collection === 'media').id
  let departureDay = 10
  const createRecord = async (collection: string, site: number, purpose: string) => {
    const marker = `${fixture.prefix}-permission-${collection}-${purpose}`
    const productID = site === fixture.sites['wings-go'] ? fixture.product.id : fixture.sideProduct.id
    if (collection === 'tour-products') {
      return create(collection, { site, slug: marker, title: marker, summary: marker,
        market: 'vietnam', durationDays: 1, durationNights: 0, heroMedia: mediaID, gallery: [mediaID],
        itineraryDays: [{ dayNumber: 1, title: 'Own delete test', summary: 'Synthetic fixture' }], _status: 'draft' })
    }
    if (collection === 'pages') {
      return create(collection, { ...createLayoutPresetData('tour-conversion', { title: marker, summary: marker }),
        site, slug: marker, title: marker, _status: 'draft' })
    }
    if (collection === 'tour-departures') {
      return create(collection, { site, tourProduct: productID, departureDate: `2027-09-${departureDay++}T00:00:00.000Z`,
        departureCity: marker, priceFrom: 23000001, currency: 'VND', availabilityStatus: 'open', _status: 'draft' })
    }
    return create(collection, { site, tourProduct: productID, variantKey: marker, label: marker, status: 'active' })
  }
  const deleteID = async (collection: string, id: number, user: any) => payload.delete({
    collection, id, req: await request(undefined, user), overrideAccess: false, context: { disableRevalidate: true },
  })
  const deleteWhere = async (collection: string, id: number, user: any) => payload.delete({
    collection, where: { id: { equals: id } }, req: await request(undefined, user), overrideAccess: false,
    context: { disableRevalidate: true },
  })
  for (const collection of ['tour-products', 'pages', 'tour-departures', 'departure-variants']) {
    const foreignSingle = await createRecord(collection, fixture.sites['wing-side'], 'foreign-single')
    const foreignBulk = await createRecord(collection, fixture.sites['wing-side'], 'foreign-bulk')
    const ownSingle = await createRecord(collection, fixture.sites['wings-go'], 'own-single')
    const ownBulk = await createRecord(collection, fixture.sites['wings-go'], 'own-bulk')
    let foreignSingleStatus: number | undefined
    await assert.rejects(deleteID(collection, foreignSingle.id, manager), (error: any) => {
      foreignSingleStatus = error.status
      return error.status === 403
    })
    assert.equal(Number((await read(collection, foreignSingle.id, true)).id), Number(foreignSingle.id))
    const foreignResult = await deleteWhere(collection, foreignBulk.id, manager)
    assert.deepEqual(foreignResult.docs, [])
    assert.deepEqual(foreignResult.errors, [])
    assert.equal(Number((await read(collection, foreignBulk.id, true)).id), Number(foreignBulk.id))

    let editorSingleStatus: number | undefined
    let editorBulkStatus: number | undefined
    await assert.rejects(deleteID(collection, ownSingle.id, fixture.editor), (error: any) => {
      editorSingleStatus = error.status
      return error.status === 403
    })
    await assert.rejects(deleteWhere(collection, ownSingle.id, fixture.editor), (error: any) => {
      editorBulkStatus = error.status
      return error.status === 403
    })
    assert.equal(Number((await read(collection, ownSingle.id, true)).id), Number(ownSingle.id))
    assert.equal(Number((await deleteID(collection, ownSingle.id, manager)).id), Number(ownSingle.id))
    const managerBulkResult = await deleteWhere(collection, ownBulk.id, manager)
    assert.deepEqual(managerBulkResult.docs.map((doc: any) => Number(doc.id)), [Number(ownBulk.id)])
    assert.deepEqual(managerBulkResult.errors, [])
    assert.equal(Number((await deleteID(collection, foreignSingle.id, fixture.user)).id), Number(foreignSingle.id))
    const adminBulkResult = await deleteWhere(collection, foreignBulk.id, fixture.user)
    assert.deepEqual(adminBulkResult.docs.map((doc: any) => Number(doc.id)), [Number(foreignBulk.id)])
    assert.deepEqual(adminBulkResult.errors, [])
    report.gates.push({ name: `${collection}-delete-permissions`, pass: true, overrideAccess: false,
      crossSiteManagerSingleStatus: foreignSingleStatus, crossSiteManagerBulkCount: foreignResult.docs.length,
      editorSingleStatus, editorBulkStatus, ownSiteManagerSingleAllowed: true,
      ownSiteManagerBulkCount: managerBulkResult.docs.length, superAdminSingleAllowed: true,
      superAdminBulkCount: adminBulkResult.docs.length })
  }
}
