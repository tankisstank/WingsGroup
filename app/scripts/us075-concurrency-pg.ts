import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { assertUs075Database } from './us075-database-guard'
import { createConcurrencyFixtures } from './us075-concurrency-fixtures'
import { proveAdditionalWriters } from './us075-concurrency-extra'
import { proveBulkMembership } from './us075-concurrency-bulk'
import { proveDeletePermissions } from './us075-concurrency-delete-access'
import { provePublicationOutcomes } from './us075-concurrency-publication'
import { proveLockTimeout } from './us075-concurrency-timeout'

assertUs075Database()
assert.equal(process.env.DATABASE_URL, 'postgresql://e2e:e2e@127.0.0.1:5592/wings_us092_us087_test')
assert.equal(process.env.PAYLOAD_SECRET, 'us092-us087-disposable-test-only')
assert.equal(process.env.LEAD_DELIVERY_REQUIRED, 'false')
for (const key of ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD', 'SMTP_FROM_EMAIL']) assert.ok(!process.env[key])

const [{ getPayload }, { default: config }, authoring, { sql }] = await Promise.all([
  import('payload'), import('../src/payload.config'), import('../src/tours/authoring'), import('@payloadcms/db-postgres'),
])
const payload = await getPayload({ config })
const report: any = { startedAt: new Date().toISOString(), gates: [], status: 'running' }
const originalBegin = payload.db.beginTransaction.bind(payload.db)
const transactionPIDs = new Map<string, number>()
payload.db.beginTransaction = async (...args) => {
  const transactionID = await originalBegin(...args)
  if (transactionID) {
    const session = payload.db.sessions![transactionID]
    const result = await payload.db.execute({ db: session.db as any, sql: sql`SELECT pg_backend_pid() AS pid` })
    transactionPIDs.set(String(transactionID), (result.rows[0] as { pid: number }).pid)
  }
  return transactionID
}
function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((complete) => { resolve = complete })
  return { promise, resolve }
}
async function bounded<T>(promise: Promise<T>, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([promise, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Timeout: ${label}`)), 15000)
    })])
  } finally {
    clearTimeout(timer)
  }
}
const barriers = new Map<string, { collection: string; id: number; entered: ReturnType<typeof deferred>; release: ReturnType<typeof deferred>; fail?: boolean }>()
const hookRemovers: Array<() => void> = []
for (const collection of ['tour-products', 'pages', 'tour-departures', 'departure-variants'] as const) {
  const hooks = payload.collections[collection].config.hooks.afterChange
  const hook = async ({ context, doc }: any) => {
    const barrier = barriers.get(String(context.us075Barrier))
    if (!barrier || barrier.collection !== collection || Number(doc.id) !== barrier.id) return doc
    barrier.entered.resolve()
    await bounded(barrier.release.promise, 'release owned writer barrier')
    if (barrier.fail) throw new Error('US075 own injected transaction failure')
    return doc
  }
  hooks.push(hook)
  hookRemovers.push(() => { hooks.splice(hooks.indexOf(hook), 1) })
}
function barrierFor(key: string, collection: string, id: number, fail = false) {
  const barrier = { collection, id, entered: deferred(), release: deferred(), fail }
  barriers.set(key, barrier)
  return barrier
}
async function blocked(req: any) {
  await bounded((async () => {
    for (;;) {
      const pid = transactionPIDs.get(String(req.transactionID))
      if (pid) {
        const result = await payload.db.pool.query(
          'SELECT 1 FROM pg_locks WHERE pid = $1 AND locktype = $2 AND NOT granted', [pid, 'advisory'],
        )
        if (result.rowCount) return
      }
      await delay(10)
    }
  })(), 'actual Payload PostgreSQL lock wait')
}
try {
  const fixture = await createConcurrencyFixtures(payload, authoring)
  report.prefix = fixture.prefix
  report.manifest = fixture.manifestPath
  const request = async (barrier?: string, user = fixture.user) => {
    const req = await authoring.createAuthoringRequest(payload, user, 'vi')
    req.context.disableRevalidate = true
    if (barrier) req.context.us075Barrier = barrier
    return req
  }
  const state = async () => authoring.buildAuthoringState({ id: fixture.product.id, locale: 'vi', payload, req: await request() })
  const publish = async (revision: string, req: any) => authoring.publishAuthoring({
    id: fixture.product.id, locale: 'vi', payload, req, revision, departureIDs: [String(fixture.departure.id)],
  })
  const read = (collection: string, id: number, draft: boolean) => payload.findByID({
    collection: collection as any, id, draft, locale: 'vi', depth: 0, fallbackLocale: false,
  }) as Promise<any>
  const update = async (collection: string, id: number, data: any, req: any) => payload.update({
    collection: collection as any, id, data, req, draft: true, locale: 'vi',
    overrideAccess: false, context: { disableRevalidate: true },
  })
  await publish((await state()).revision, await request(undefined, fixture.editor))
  report.gates.push({ name: 'assigned-site-editor-publication', pass: true })
  const cases = [
    { collection: 'tour-products', id: fixture.product.id, field: 'title' },
    { collection: 'pages', id: fixture.wrapperID, field: 'title' },
    { collection: 'tour-departures', id: fixture.departure.id, field: 'departureCity' },
    { collection: 'departure-variants', id: fixture.variant.id, field: 'summaryOverride' },
  ]
  for (const test of cases) {
    const { collection, id, field } = test
    const oldRevision = (await state()).revision
    const beforePublic = await read(collection, id, false)
    const marker = `${fixture.prefix}-${collection}-writer-first`
    const key = `${collection}-writer-first`
    const barrier = barrierFor(key, collection, id)
    const writer = update(collection, id, { [field]: marker }, await request(key))
    await bounded(barrier.entered.promise, key)
    const publishReq = await request()
    const publication = publish(oldRevision, publishReq).then(
      () => ({ status: 200, code: null }), (error: any) => ({ status: error.status, code: error.code }),
    )
    await blocked(publishReq)
    barrier.release.resolve()
    await writer
    const rejected = await publication
    assert.equal(rejected.status, 409)
    assert.equal(rejected.code, 'stale_revision')
    assert.equal((await read(collection, id, true))[field], marker)
    if (collection !== 'departure-variants') assert.equal((await read(collection, id, false))[field], beforePublic[field])
    else assert.equal((await read(collection, id, false))[field], marker)
    report.gates.push({ name: key, pass: true, observedDatabaseLockWait: true, staleStatus: rejected.status,
      savedValueRetained: true, savedDraftRetained: collection !== 'departure-variants',
      publishedSnapshotRetained: collection !== 'departure-variants',
      unversionedVariantImmediatelyPublic: collection === 'departure-variants' })
    barriers.delete(key)
    await publish((await state()).revision, await request())

    const publishFirstKey = `${collection}-publish-first`
    const publicationBarrier = barrierFor(publishFirstKey, 'pages', fixture.wrapperID)
    const publicBefore = await read(collection, id, false)
    const publicationReq = await request(publishFirstKey)
    const publicationFirst = publish((await state()).revision, publicationReq)
    await bounded(publicationBarrier.entered.promise, publishFirstKey)
    const nextMarker = `${fixture.prefix}-${collection}-saved-after-publication`
    const writerReq = await request()
    const waitingWriter = update(collection, id, { [field]: nextMarker }, writerReq)
    await blocked(writerReq)
    publicationBarrier.release.resolve()
    await publicationFirst
    await waitingWriter
    assert.equal((await read(collection, id, true))[field], nextMarker)
    if (collection !== 'departure-variants') {
      assert.equal((await read(collection, id, false))[field], publicBefore[field])
      assert.equal((await read(collection, id, true))._status, 'draft')
      if (collection === 'pages') {
        assert.equal((await read(collection, id, true)).publishedAt, (await read(collection, id, false)).publishedAt)
      }
    } else assert.equal((await read(collection, id, false))[field], nextMarker)
    report.gates.push({ name: publishFirstKey, pass: true, observedDatabaseLockWait: true,
      savedValueRetained: true, savedDraftRetained: collection !== 'departure-variants',
      publishedSnapshotRetained: collection !== 'departure-variants',
      unversionedVariantImmediatelyPublic: collection === 'departure-variants' })
    barriers.delete(publishFirstKey)
  }
  report.variantLimit = 'DepartureVariants has no versions/drafts configuration; draft:true writes are immediately public. No schema change was authorized. Its edits serialize and invalidate authoring revision, but cannot provide saved-draft/public isolation.'

  const failureKey = 'publication-rollback'
  const failureBarrier = barrierFor(failureKey, 'tour-products', fixture.product.id, true)
  const beforeFailure = {
    product: await read('tour-products', fixture.product.id, false),
    wrapper: await read('pages', fixture.wrapperID, false),
    draft: await read('tour-products', fixture.product.id, true),
  }
  const failedPublishReq = await request(failureKey)
  const failedPublication = publish((await state()).revision, failedPublishReq).then(
    () => null, (error: Error) => error.message,
  )
  await bounded(failureBarrier.entered.promise, failureKey)
  const nextWriterReq = await request()
  const nextWriter = update('tour-products', fixture.product.id, { summary: `${fixture.prefix}-after-rollback` }, nextWriterReq)
  await blocked(nextWriterReq)
  failureBarrier.release.resolve()
  assert.match((await failedPublication) || '', /injected transaction failure/)
  await nextWriter
  assert.equal((await read('tour-products', fixture.product.id, false)).title, beforeFailure.product.title)
  assert.equal((await read('pages', fixture.wrapperID, false)).title, beforeFailure.wrapper.title)
  assert.equal((await read('tour-products', fixture.product.id, true)).title, beforeFailure.draft.title)
  assert.equal((await read('tour-products', fixture.product.id, true)).summary, `${fixture.prefix}-after-rollback`)
  report.gates.push({ name: failureKey, pass: true, publicSnapshotRetained: true, draftRetained: true, waitingWriterCompleted: true })
  barriers.delete(failureKey)

  const independentKey = 'cross-site-independent'
  const independentBarrier = barrierFor(independentKey, 'tour-products', fixture.product.id)
  const heldWrite = update('tour-products', fixture.product.id, { summary: 'Held WingsGo write' }, await request(independentKey))
  await bounded(independentBarrier.entered.promise, independentKey)
  await bounded(update('tour-products', fixture.sideProduct.id, { summary: 'Independent WingSide write' }, await request()), 'cross-site independent saved draft')
  independentBarrier.release.resolve()
  await heldWrite
  report.gates.push({ name: independentKey, pass: true })
  barriers.delete(independentKey)

  await proveAdditionalWriters({ fixture, payload, authoring, report, request, state, publish, read, update,
    barrierFor, barriers, bounded, blocked })
  await proveBulkMembership({ fixture, payload, authoring, report, request, state, read, update,
    barrierFor, barriers, bounded })
  await proveDeletePermissions({ fixture, payload, report, request, read })
  await proveLockTimeout({ fixture, payload, report, request, state, publish, read, update,
    barrierFor, barriers, bounded, blocked })
  await provePublicationOutcomes({ fixture, payload, authoring, report, request, state, publish, read, update })

  report.status = 'passed'
} catch (error) {
  report.status = 'failed'
  report.error = error instanceof Error ? error.stack : String(error)
} finally {
  for (const barrier of barriers.values()) barrier.release.resolve()
  hookRemovers.forEach((remove) => remove())
  payload.db.beginTransaction = originalBegin
  report.finishedAt = new Date().toISOString()
  const reportPath = `artifacts/us075-concurrency/${report.prefix || 'us075-concurrency'}-proof.json`
  await writeFile(reportPath, JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report, null, 2))
  await payload.destroy()
}
process.exit(report.status === 'passed' ? 0 : 1)
