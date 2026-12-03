import assert from 'node:assert/strict'

export async function proveLockTimeout(options: any) {
  const { fixture, payload, report, request, state, publish, read, update, barrierFor, barriers, bounded, blocked } = options
  const key = 'transaction-local-lock-timeout'
  const barrier = barrierFor(key, 'tour-products', fixture.product.id)
  const before = await read('tour-products', fixture.product.id, false)
  const revision = (await state()).revision
  const heldWrite = update('tour-products', fixture.product.id,
    { summary: `${fixture.prefix}-timeout-holder` }, await request(key))
  await bounded(barrier.entered.promise, 'timeout holder has real transaction lock')
  const writerReq = await request()
  const publishReq = await request()
  const started = Date.now()
  const failure = (operation: Promise<any>) => operation.then(
    () => ({ status: 200 }), (error: any) => ({ status: error.status }),
  )
  const writer = failure(update('tour-products', fixture.product.id,
    { summary: `${fixture.prefix}-must-not-save` }, writerReq))
  const publication = failure(publish(revision, publishReq))
  try {
    await Promise.all([blocked(writerReq), blocked(publishReq)])
    // An unrelated site remains writable while both Go requests wait and time out.
    await bounded(update('tour-products', fixture.sideProduct.id,
      { summary: `${fixture.prefix}-independent-during-timeout` }, await request()), 'other site during lock timeout')
    assert.deepEqual(await bounded(Promise.all([writer, publication]), 'database lock timeouts'),
      [{ status: 503 }, { status: 503 }])
    const elapsedMS = Date.now() - started
    assert.ok(elapsedMS >= 4000 && elapsedMS < 12000, `Actual timeout elapsed ${elapsedMS}ms`)
    assert.ok(!writerReq.transactionID && !publishReq.transactionID)
    assert.deepEqual(await read('tour-products', fixture.product.id, false), before)
    barrier.release.resolve()
    await heldWrite
    assert.equal((await read('tour-products', fixture.product.id, true)).summary, `${fixture.prefix}-timeout-holder`)
    await update('tour-products', fixture.product.id, { summary: `${fixture.prefix}-timeout-reused-request` }, writerReq)
    const recovered = await publish((await state()).revision, publishReq)
    assert.equal(recovered.committed, true)
    assert.equal((await read('tour-products', fixture.product.id, false)).summary, `${fixture.prefix}-timeout-reused-request`)
    const pool = await payload.db.pool.query('SELECT 1 AS reusable')
    assert.equal(pool.rows[0].reusable, 1)
    report.gates.push({ name: key, pass: true, observedDatabaseLockWait: true, elapsedMS,
      ordinaryWriteStatus: 503, publicationStatus: 503, publicSnapshotRetainedDuringTimeout: true,
      sameRequestObjectsReusedSuccessfully: true, poolReusable: true, otherSiteIndependent: true })
  } finally {
    barrier.release.resolve()
    await Promise.allSettled([heldWrite, writer, publication])
    barriers.delete(key)
  }
}
