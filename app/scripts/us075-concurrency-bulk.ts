import assert from 'node:assert/strict'

export async function proveBulkMembership(options: any) {
  const { fixture, payload, authoring, report, request, state, read, update, barrierFor, barriers, bounded } = options
  const gates = new Map<string, { entered: ReturnType<typeof barrierFor>['entered']; release: ReturnType<typeof barrierFor>['release'] }>()
  const hooks = payload.collections['tour-departures'].config.hooks.beforeOperation
  const hook = async ({ args, context, operation }: any) => {
    const gate = gates.get(String(context.us075BulkBarrier))
    if (gate && ['update', 'delete'].includes(operation)) {
      gate.entered.resolve()
      await bounded(gate.release.promise, 'release bulk after scope discovery')
    }
    return args
  }
  hooks.push(hook)
  let caseIndex = 0
  try {
    for (const operation of ['update', 'delete']) {
      for (const initiallyEmpty of [false, true]) {
        const key = `bulk-${operation}-${initiallyEmpty ? 'empty' : 'selected'}-late-entrant`
        const targetCity = `${fixture.prefix}-${key}`
        const departureDay = 10 + caseIndex++
        const createDeparture = async (site: number, product: number, city: string, price: number, day: number) => {
          const document = await payload.create({ collection: 'tour-departures', req: await request(),
            context: { disableRevalidate: true }, data: {
              site, tourProduct: product, departureCity: city, departureDate: `2027-08-${day}T00:00:00.000Z`,
              priceFrom: price, currency: 'VND', availabilityStatus: 'open', _status: 'published',
            } })
          fixture.manifest.owned.push({ collection: 'tour-departures', id: document.id })
          await fixture.save()
          return document
        }
        const candidate = await createDeparture(fixture.sites['wing-side'], fixture.sideProduct.id,
          initiallyEmpty ? `${targetCity}-not-selected` : targetCity, 21000001, departureDay)
        const entrant = await createDeparture(fixture.sites['wings-go'], fixture.product.id,
          `${targetCity}-not-member-yet`, 21000002, departureDay)
        const ownedIDs = [candidate.id, entrant.id]
        const gate = barrierFor(key, 'tour-departures', candidate.id)
        gates.set(key, gate)
        const req = await request()
        req.context.us075BulkBarrier = key
        const where = { and: [{ id: { in: ownedIDs } }, { departureCity: { equals: targetCity } }] }
        const bulkPromise = operation === 'update'
          ? payload.update({ collection: 'tour-departures', where, draft: true, data: { priceFrom: 77000001 },
              req, overrideAccess: false, context: { disableRevalidate: true } })
          : payload.delete({ collection: 'tour-departures', where, req, overrideAccess: false,
              context: { disableRevalidate: true } })
        await bounded(gate.entered.promise, 'bulk scope frozen before native target query')

        // Go can enter the predicate while the initial bulk candidates occupy only WingSide.
        await bounded(update('tour-departures', entrant.id, { departureCity: targetCity }, await request()),
          'late entrant saves independently of the selected site')
        const publishKey = `${key}-publication`
        const publicationBarrier = barrierFor(publishKey, 'pages', fixture.wrapperID)
        const publishReq = await request(publishKey)
        const publication = authoring.publishAuthoring({ id: fixture.product.id, locale: 'vi', payload, req: publishReq,
          revision: (await state()).revision, departureIDs: [String(fixture.departure.id), String(entrant.id)] })
        await bounded(publicationBarrier.entered.promise, 'publish checked entrant revision and holds Go lock')

        gate.release.resolve()
        const bulkResult = await bounded(bulkPromise, 'bulk completes while entrant publication is held')
        assert.equal(bulkResult.errors.length, 0)
        assert.deepEqual(bulkResult.docs.map((doc: any) => Number(doc.id)), initiallyEmpty ? [] : [Number(candidate.id)])
        assert.equal((await read('tour-departures', entrant.id, true)).priceFrom, 21000002)
        publicationBarrier.release.resolve()
        await bounded(publication, 'publication after bulk excludes the unselected entrant')
        assert.equal((await read('tour-departures', entrant.id, false)).priceFrom, 21000002)
        assert.equal((await read('tour-departures', entrant.id, true)).departureCity, targetCity)
        if (operation === 'update') {
          assert.equal((await read('tour-departures', candidate.id, true)).priceFrom, initiallyEmpty ? 21000001 : 77000001)
          assert.equal((await read('tour-departures', candidate.id, false)).priceFrom, 21000001)
        } else if (!initiallyEmpty) {
          await assert.rejects(read('tour-departures', candidate.id, true), (error: any) => error.status === 404)
        } else {
          assert.equal((await read('tour-departures', candidate.id, true)).priceFrom, 21000001)
        }
        report.gates.push({ name: key, pass: true, actualPayloadBulkOperation: true,
          matchedAtDiscovery: initiallyEmpty ? 0 : 1, bulkResultCount: bulkResult.docs.length,
          lateEntrantExcluded: true, publicationSnapshotRetained: true, unrelatedSiteSaveCompleted: true })
        barriers.delete(key)
        barriers.delete(publishKey)
        gates.delete(key)
      }
    }
  } finally {
    for (const gate of gates.values()) gate.release.resolve()
    hooks.splice(hooks.indexOf(hook), 1)
  }
}
