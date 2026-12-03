import assert from 'node:assert/strict'
import { sql } from '@payloadcms/db-postgres'
import { validateUs075Environment } from '../../scripts/us075-database-guard'

// This check precedes importing Payload/config; no fallback database is permitted.
validateUs075Environment(process.env)
assert.equal(process.env.DATABASE_URL, 'postgresql://e2e:e2e@127.0.0.1:5592/wings_us092_us087_test')
assert.equal(process.env.PAYLOAD_SECRET, 'us092-us087-disposable-test-only')
assert.equal(process.env.LEAD_DELIVERY_REQUIRED, 'false')
assert.equal(process.env.PGOPTIONS, '-c default_transaction_read_only=on')
for (const [key, value] of Object.entries(process.env)) {
  if (key.startsWith('SMTP_')) assert.ok(!value, `${key} must be absent`)
}

const [{ getPayload }, { default: config }, { resolvePublicTourRoute }] = await Promise.all([
  import('payload'),
  import('../../src/payload.config'),
  import('../../src/tours/publicTourRoute'),
])
validateUs075Environment(process.env)
const payload = await getPayload({ config })
try {
  // The parent replaces its manifest during QA; keep this read-only proof on the reviewed identity.
  const fixture = { id: 46, site: 2, slug: 'us075-20261105-08d1f354-go-authoring' }
  const product = await payload.findByID({
    collection: 'tour-products', id: fixture.id, depth: 0, draft: false,
    overrideAccess: true, locale: 'vi', fallbackLocale: false,
    select: { id: true, slug: true, site: true, wrapperPage: true, _status: true },
  })
  assert.equal(product._status, 'published')
  assert.equal(product.site, fixture.site)
  const source = `/tour/${fixture.slug}`
  const target = `/tour/${product.slug}`
  assert.notEqual(source, target, 'Existing fixture must retain its published rename')
  const headers = new Headers({ 'x-site-host': 'wingsgo.vn', 'x-public-path': source })
  const firstLookupStarted = Date.now()
  const renamed = await resolvePublicTourRoute(payload, headers)
  const firstLookupMS = Date.now() - firstLookupStarted
  assert.deepEqual(renamed, { action: 'redirect', target })
  headers.set('x-public-path', target)
  assert.deepEqual(await resolvePublicTourRoute(payload, headers), { action: 'none' })
  headers.set('x-site-host', 'wingside.vn')
  headers.set('x-public-path', source)
  assert.deepEqual(await resolvePublicTourRoute(payload, headers), { action: 'notFound' })
  const originalFind = payload.find.bind(payload)
  const baselineSessions = Object.keys(payload.db.sessions || {}).length
  const started = Date.now()
  let blocked = false
  payload.find = (async (options: any) => {
    if (!blocked) {
      blocked = true
      const session = payload.db.sessions?.[await options.req.transactionID]
      assert.ok(session?.db)
      await payload.db.execute({ db: session.db as Parameters<typeof payload.db.execute>[0]['db'], sql: sql`select pg_sleep(2)` })
    }
    return originalFind(options)
  }) as typeof payload.find
  try {
    await assert.rejects(resolvePublicTourRoute(payload, headers))
  } finally {
    payload.find = originalFind
  }
  const blockedDuration = Date.now() - started
  assert.ok(blockedDuration < 1400, `Blocked query ended in ${blockedDuration}ms`)
  assert.equal(Object.keys(payload.db.sessions || {}).length, baselineSessions)
  assert.deepEqual(await resolvePublicTourRoute(payload, headers), { action: 'notFound' })
  const Pool = payload.db.pool.constructor as new (options: Record<string, unknown>) => typeof payload.db.pool
  const isolatedPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 200 })
  const held = await isolatedPool.connect()
  const acquisitionStarted = Date.now()
  try {
    await assert.rejects(isolatedPool.connect())
    assert.ok(Date.now() - acquisitionStarted < 600)
  } finally {
    held.release()
  }
  const reused = await isolatedPool.connect()
  assert.equal((await reused.query('select 1 as ok')).rows[0].ok, 1)
  reused.release()
  await isolatedPool.end()
  const localeLookups = []
  for (const path of ['/en', '/en/gioi-thieu', '/en/posts']) {
    headers.set('x-site-host', 'wingsgo.vn')
    headers.set('x-public-path', path)
    const localeStarted = Date.now()
    const decision = await resolvePublicTourRoute(payload, headers)
    assert.equal(decision.action, 'temporaryRedirect')
    assert.ok('locale' in decision && decision.locale === 'vi')
    localeLookups.push({ path, durationMS: Date.now() - localeStarted, decision })
  }
  console.log(JSON.stringify({ firstLookupMS, localeLookups }))
  console.log(JSON.stringify({ resourceBudget: 'PASS', blockedDuration, sessionsRecovered: true, poolWaitRecovered: true }))
  console.log(JSON.stringify({ at: new Date().toISOString(), result: 'PASS', fixtureID: product.id, source, target, renamed, writes: 0 }))
} finally {
  await payload.destroy()
}
process.exit(0)
