import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { assertUs075Database } from './us075-database-guard'
import type { Us075Fixture } from './us075-acceptance-fixtures'

async function proveTransactions() {
  assertUs075Database()
  const fixture = JSON.parse(await readFile('artifacts/us075-fixtures.json', 'utf8')) as Us075Fixture
  assert.match(fixture.prefix, /^us075-20261105-/)
  const [{ getPayload }, { default: config }, authoring] = await Promise.all([
    import('payload'),
    import('../src/payload.config'),
    import('../src/tours/authoring'),
  ])
  const payload = await getPayload({ config })
  const report: Record<string, unknown> = { startedAt: new Date().toISOString(), prefix: fixture.prefix, gates: {} }
  const gates = report.gates as Record<string, unknown>
  const manager = await payload.findByID({ collection: 'users', id: fixture.users.manager.id })
  const product = fixture.products['go-authoring']
  const rollback = fixture.products['go-rollback']
  const request = () => authoring.createAuthoringRequest(payload, manager, 'vi')
  const read = (id: number) => payload.findByID({ collection: 'tour-products', id, depth: 0, draft: true, locale: 'vi' })
  const pages = (slug: string) => payload.find({ collection: 'pages', depth: 0, draft: true, locale: 'vi', where: {
    and: [{ site: { equals: product.site } }, { pathname: { equals: `/tour/${slug}` } }],
  } })
  const versions = (id: number) => payload.findVersions({ collection: 'tour-products', where: { parent: { equals: id } }, limit: 1 })
  const originalUpdate = payload.update.bind(payload)
  try {
    assert.equal(payload.db.packageName, '@payloadcms/db-postgres')
    const hub = await payload.find({ collection: 'pages', depth: 0, where: {
      and: [{ site: { equals: product.site } }, { pathname: { equals: '/tour' } }],
    } })
    assert.ok(hub.docs.length, 'Existing WingsGo /tour hub is required; never overwrite baseline')
    const beforeVersions = (await versions(rollback.id)).totalDocs
    payload.update = (async (options: any) => {
      const result = await originalUpdate(options)
      if (options.collection === 'tour-products' && Number(options.id) === rollback.id) {
        throw new Error('US075 injected after product link write')
      }
      return result
    }) as typeof payload.update
    await assert.rejects(authoring.provisionAuthoring({ id: rollback.id, locale: 'vi', payload, req: await request() }), /US075 injected/)
    payload.update = originalUpdate
    assert.equal((await pages(rollback.slug)).totalDocs, 0)
    assert.ok(!(await read(rollback.id)).wrapperPage)
    assert.equal((await versions(rollback.id)).totalDocs, beforeVersions)
    gates.provisionRollback = { pass: true, wrapperRows: 0, versionsUnchanged: true }

    const first = await authoring.provisionAuthoring({ id: product.id, locale: 'vi', payload, req: await request() })
    const second = await authoring.provisionAuthoring({ id: product.id, locale: 'vi', payload, req: await request() })
    assert.ok(first.wrapper)
    assert.ok(second.wrapper)
    assert.equal(first.wrapper.id, second.wrapper.id)
    assert.equal((await pages(product.slug)).totalDocs, 1)
    assert.equal((await read(product.id))._status, 'draft')
    gates.provisionIdempotent = { pass: true, wrapperID: first.wrapper.id, wrapperRows: 1, autoPublished: false }

    await originalUpdate({ collection: 'tour-products', id: product.id, locale: 'vi', draft: true,
      req: await request(), context: { disableRevalidate: true }, data: { wrapperPage: null } })
    const relinkVersions = (await versions(product.id)).totalDocs
    payload.update = (async (options: any) => {
      const result = await originalUpdate(options)
      if (options.collection === 'tour-products' && Number(options.id) === product.id) {
        throw new Error('US075 injected after relink write')
      }
      return result
    }) as typeof payload.update
    await assert.rejects(authoring.relinkAuthoring({ id: product.id, locale: 'vi', payload, req: await request(), wrapperID: first.wrapper.id }), /US075 injected/)
    payload.update = originalUpdate
    assert.ok(!(await read(product.id)).wrapperPage)
    assert.equal((await versions(product.id)).totalDocs, relinkVersions)
    gates.relinkRollback = { pass: true, relationshipUnchanged: true, versionsUnchanged: true }
    const linked = await authoring.relinkAuthoring({ id: product.id, locale: 'vi', payload, req: await request(), wrapperID: first.wrapper.id })
    assert.ok(linked.wrapper)
    assert.equal(linked.wrapper.id, first.wrapper.id)
    gates.relink = { pass: true, wrapperID: linked.wrapper.id }

    const state = await authoring.buildAuthoringState({ id: product.id, locale: 'vi', payload, req: await request() })
    const publishVersions = (await versions(product.id)).totalDocs
    payload.update = (async (options: any) => {
      const result = await originalUpdate(options)
      if (options.collection === 'tour-departures' && Number(options.id) === fixture.departures.go[0]) {
        throw new Error('US075 injected after departure publish write')
      }
      return result
    }) as typeof payload.update
    await assert.rejects(authoring.publishAuthoring({ id: product.id, locale: 'vi', payload, req: await request(), revision: state.revision,
      departureIDs: [String(fixture.departures.go[0])] }), /US075 injected/)
    payload.update = originalUpdate
    assert.equal((await read(product.id))._status, 'draft')
    const wrapper = await payload.findByID({ collection: 'pages', id: first.wrapper.id, depth: 0 })
    const departure = await payload.findByID({ collection: 'tour-departures', id: fixture.departures.go[0], depth: 0 })
    assert.equal(wrapper._status, 'draft')
    assert.equal(departure._status, 'draft')
    assert.equal((await versions(product.id)).totalDocs, publishVersions)
    gates.publishRollback = { pass: true, productDraft: true, wrapperDraft: true, departureDraft: true, versionsUnchanged: true }
    const provisionRollbackTour = await authoring.provisionAuthoring({ id: rollback.id, locale: 'vi', payload, req: await request() })
    assert.ok(provisionRollbackTour.wrapper)
    const redirectDeparture = await payload.create({ collection: 'tour-departures', draft: true,
      req: await request(), context: { disableRevalidate: true }, data: {
        site: rollback.site, tourProduct: rollback.id, departureDate: '2027-05-12T00:00:00.000Z',
        departureCity: `${fixture.prefix}-redirect-rollback`, priceFrom: 15000000, currency: 'VND',
        availabilityStatus: 'open', _status: 'draft',
      } })
    fixture.owned.push({ collection: 'tour-departures', id: Number(redirectDeparture.id) })
    await writeFile('artifacts/us075-fixtures.json', `${JSON.stringify(fixture, null, 2)}\n`)
    const redirectReady = await authoring.buildAuthoringState({ id: rollback.id, locale: 'vi', payload, req: await request() })
    await authoring.publishAuthoring({ id: rollback.id, locale: 'vi', payload, req: await request(),
      revision: redirectReady.revision, departureIDs: [String(redirectDeparture.id)] })
    const changedSlug = `${rollback.slug}-rollback-target`
    await originalUpdate({ collection: 'tour-products', id: rollback.id, locale: 'vi', draft: true,
      req: await request(), context: { disableRevalidate: true }, data: { slug: changedSlug, _status: 'draft' } })
    const replacement = await authoring.provisionAuthoring({ id: rollback.id, locale: 'vi', payload, req: await request() })
    assert.ok(replacement.wrapper)
    const redirectRevision = await authoring.buildAuthoringState({ id: rollback.id, locale: 'vi', payload, req: await request() })
    const beforeRedirectVersions = (await versions(rollback.id)).totalDocs
    payload.update = (async (options: Parameters<typeof originalUpdate>[0]) => {
      const result = await originalUpdate(options)
      if (options.collection === 'tour-departures' && Number('id' in options ? options.id : NaN) === Number(redirectDeparture.id)) {
        throw new Error('US075 injected after redirect and publish writes')
      }
      return result
    }) as typeof payload.update
    await assert.rejects(authoring.publishAuthoring({ id: rollback.id, locale: 'vi', payload, req: await request(),
      revision: redirectRevision.revision, departureIDs: [String(redirectDeparture.id)] }), /US075 injected/)
    payload.update = originalUpdate
    const redirectRows = await payload.find({ collection: 'redirects', where: { from: { equals: `/tour/${rollback.slug}` } } })
    assert.equal(redirectRows.totalDocs, 0)
    const publishedBefore = await payload.findByID({ collection: 'tour-products', id: rollback.id, depth: 0, draft: false, locale: 'vi' })
    assert.equal(publishedBefore.slug, rollback.slug)
    assert.equal((await read(rollback.id)).slug, changedSlug)
    assert.equal((await versions(rollback.id)).totalDocs, beforeRedirectVersions)
    const replacementPage = await payload.findByID({ collection: 'pages', id: replacement.wrapper.id, depth: 0, draft: false })
    assert.equal(replacementPage._status, 'draft')
    gates.redirectPublishRollback = { pass: true, redirectRows: 0, publishedSlugPreserved: true,
      savedDraftPreserved: true, versionsUnchanged: true, previousWrapperID: provisionRollbackTour.wrapper.id,
      replacementWrapperID: replacement.wrapper.id }
    report.status = 'passed'
  } catch (error) {
    report.status = 'failed'
    report.error = error instanceof Error ? error.stack : String(error)
    throw error
  } finally {
    payload.update = originalUpdate
    report.finishedAt = new Date().toISOString()
    await writeFile('artifacts/us075-postgres-proof.json', `${JSON.stringify(report, null, 2)}\n`)
    await payload.destroy()
  }
  console.log(JSON.stringify(report))
}

proveTransactions().then(() => process.exit(0)).catch((error) => {
  console.error(error)
  process.exit(1)
})
