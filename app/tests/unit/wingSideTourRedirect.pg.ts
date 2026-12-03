import assert from 'node:assert/strict'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'
import { buildConfig, createLocalReq, getPayload, type CollectionConfig, type Where } from 'payload'

import { prepareWingSideTourRedirect } from '../../src/tours/wingSideTourRedirect'
import { resolvePublicTourRoute } from '../../src/tours/publicTourRoute'

// Never load the application's environment/config or connect to a shared database.
const connection = new URL(process.env.WINGSIDE_REDIRECT_TEST_DATABASE_URL || 'invalid:')
assert.equal(connection.protocol, 'postgresql:')
assert.equal(connection.hostname, '127.0.0.1')
assert.equal(connection.pathname, '/wing_side_redirect_test')
assert.equal(connection.username, 'us110')
assert.equal(connection.password, 'us110-local-only')
assert.ok(connection.port)

const sites: CollectionConfig = {
  slug: 'sites',
  access: { read: () => true },
  fields: [
    { name: 'code', type: 'text' },
    { name: 'isActive', type: 'checkbox' },
    { name: 'primaryDomain', type: 'text' },
    { name: 'defaultLocale', type: 'select', options: ['en', 'vi'] },
    { name: 'supportedLocales', type: 'select', options: ['en', 'vi'], hasMany: true },
  ],
}
const pages: CollectionConfig = {
  slug: 'pages',
  access: { read: () => true, readVersions: () => true },
  versions: { drafts: true, maxPerDoc: 50 },
  fields: [
    { name: 'site', type: 'relationship', relationTo: 'sites' },
    { name: 'pathname', type: 'text' },
    { name: 'slug', type: 'text' },
    { name: 'title', type: 'text', localized: true },
  ],
}
const tours: CollectionConfig = {
  slug: 'tour-products',
  access: { read: () => true, readVersions: () => true },
  versions: { drafts: true, maxPerDoc: 50 },
  fields: [
    { name: 'site', type: 'relationship', relationTo: 'sites' },
    { name: 'slug', type: 'text' },
    { name: 'wrapperPage', type: 'relationship', relationTo: 'pages' },
    { name: 'title', type: 'text', localized: true },
  ],
}
const config = buildConfig({
  secret: 'us110-disposable-redirect-test-only',
  admin: { disable: true },
  typescript: { autoGenerate: false },
  localization: { locales: ['en', 'vi'], defaultLocale: 'en', fallback: false },
  db: postgresAdapter({ pool: { connectionString: connection.toString() }, push: true }),
  collections: [sites, pages, tours],
  plugins: [redirectsPlugin({ collections: ['pages'], redirectTypes: ['301', '307'] })],
})

const payload = await getPayload({ config })
const activeTransactions = new Set<string | number>()
try {
  const site = await payload.create({ collection: 'sites', data: {
    code: 'wing-side', name: 'Test', isActive: true, primaryDomain: 'wingside.vn',
    defaultLocale: 'en', supportedLocales: ['en'],
  } })
  const page = await payload.create({ collection: 'pages', locale: 'en', data: {
    site: site.id, title: 'Test Page', slug: 'old', pathname: '/tour/old', _status: 'published',
  } as never })
  const tour = await payload.create({ collection: 'tour-products', locale: 'en', data: {
    site: site.id, title: 'Test Tour', slug: 'old', wrapperPage: page.id, _status: 'published',
  } as never })
  const input = { siteID: site.id, pageID: page.id, tourID: tour.id, from: '/tour/old', to: '/tour/new' }
  const transaction = async () => {
    const req = await createLocalReq({ locale: 'en', context: {} }, payload)
    const id = await payload.db.beginTransaction()
    assert.ok(id)
    req.transactionID = id
    activeTransactions.add(id)
    return req
  }
  const finish = async (req: Awaited<ReturnType<typeof transaction>>, commit: boolean) => {
    const id = await req.transactionID
    assert.ok(id)
    if (commit) await payload.db.commitTransaction(id)
    else await payload.db.rollbackTransaction(id)
    activeTransactions.delete(id)
  }
  const assertBlocked = async () => {
    const deadline = Date.now() + 3000
    while (Date.now() < deadline) {
      const result = await payload.db.pool.query<{ waiting: number }>(`
        SELECT count(*)::int AS waiting FROM pg_locks
        WHERE relation = 'redirects'::regclass AND NOT granted
      `)
      if (result.rows[0].waiting > 0) return
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
    assert.fail('Expected a real PostgreSQL writer waiting on redirects')
  }

  // An ordinary plugin writer, unaware of the helper, must wait for its table lock.
  const rollback = await transaction()
  assert.equal(await prepareWingSideTourRedirect(rollback, input), true)
  const ordinaryWriter = payload.create({ collection: 'redirects', data: {
    from: '/tour/unrelated', type: '301', to: { type: 'custom', url: '/tour/elsewhere' },
  } })
  await assertBlocked()
  await finish(rollback, false)
  const unrelated = await ordinaryWriter
  assert.equal((await payload.count({ collection: 'redirects', where: { from: { equals: '/tour/old' } } })).totalDocs, 0)
  assert.ok(unrelated.id)
  console.log('PASS: existing redirect writer waited; rollback left no redirect')

  // A waiting helper must see the first helper's committed redirect, not a stale snapshot.
  const first = await transaction()
  const second = await transaction()
  await prepareWingSideTourRedirect(first, input)
  const competing = prepareWingSideTourRedirect(second, input).then(
    () => ({ code: 'unexpected_success' }),
    (error: Error & { code?: string }) => error,
  )
  await assertBlocked()
  await payload.update({ collection: 'pages', id: page.id, locale: 'en', req: first, data: {
    pathname: '/tour/new', slug: 'new', _status: 'published',
  } })
  await payload.update({ collection: 'tour-products', id: tour.id, locale: 'en', req: first, data: {
    slug: 'new', _status: 'published',
  } })
  await finish(first, true)
  assert.equal((await competing).code, 'redirect_conflict')
  await finish(second, false)
  console.log('PASS: concurrent preparations serialized and the loser rejected committed conflict')

  const resolve = (path: string) => resolvePublicTourRoute(payload, new Headers({
    'x-site-host': 'wingside.vn', 'x-public-path': path,
  }))
  const started = Date.now()
  assert.deepEqual(await resolve('/tour/old'), { action: 'redirect', target: '/tour/new' })
  console.log(`PASS: real public resolver followed Page reference (${Date.now() - started}ms)`)

  const again = await transaction()
  assert.equal(await prepareWingSideTourRedirect(again, { ...input, from: '/tour/new', to: '/tour/final' }), true)
  await payload.update({ collection: 'pages', id: page.id, locale: 'en', req: again, data: {
    pathname: '/tour/final', slug: 'final', _status: 'published',
  } })
  await payload.update({ collection: 'tour-products', id: tour.id, locale: 'en', req: again, data: {
    slug: 'final', _status: 'published',
  } })
  await finish(again, true)
  for (const path of ['/tour/old', '/tour/new']) {
    assert.deepEqual(await resolve(path), { action: 'redirect', target: '/tour/final' })
  }
  assert.deepEqual(await resolve('/tour/final'), { action: 'none' })
  const content = await transaction()
  assert.equal(await prepareWingSideTourRedirect(content, { ...input, from: null, to: '/tour/final' }), false)
  await finish(content, true)
  console.log('PASS: repeated rename retained Page ID; content-only call made no redirect')

  const redirects = await payload.find({
    collection: 'redirects', depth: 0, pagination: false,
    where: { from: { in: ['/tour/old', '/tour/new'] } },
  })
  assert.equal(redirects.docs.length, 2)
  for (const redirect of redirects.docs) {
    assert.equal(typeof redirect.id, 'number')
    const proof = await payload.find({
      collection: 'payload-kv', depth: 0,
      where: { key: { equals: `wing-side:tour-redirect:${redirect.id}` } },
    })
    assert.equal(proof.docs.length, 1)
    assert.deepEqual(proof.docs[0].data, {
      from: redirect.from, siteID: site.id, pageID: page.id, tourID: tour.id,
    })
  }
  // Delete real retained versions, leaving the current published Page and Tour intact.
  for (const collection of ['pages', 'tour-products'] as const) {
    const where: Where = { and: [
      { parent: { equals: collection === 'pages' ? page.id : tour.id } },
      collection === 'pages'
        ? { 'version.pathname': { in: ['/tour/old', '/tour/new'] } }
        : { 'version.slug': { in: ['old', 'new'] } },
    ] }
    assert.ok((await payload.countVersions({ collection, where })).totalDocs > 0)
    await payload.db.deleteVersions({ collection, where })
    assert.equal((await payload.countVersions({ collection, where })).totalDocs, 0)
  }
  const prunedContent = await transaction()
  assert.equal(await prepareWingSideTourRedirect(prunedContent, {
    ...input, from: null, to: '/tour/final',
  }), false)
  await payload.update({ collection: 'pages', id: page.id, locale: 'en', req: prunedContent, data: {
    title: 'Republished Page after pruning', _status: 'published',
  } })
  await payload.update({ collection: 'tour-products', id: tour.id, locale: 'en', req: prunedContent, data: {
    title: 'Republished Tour after pruning', _status: 'published',
  } })
  await finish(prunedContent, true)
  const afterPruning = await payload.find({
    collection: 'redirects', depth: 0, pagination: false,
    where: { from: { in: ['/tour/old', '/tour/new'] } },
  })
  assert.deepEqual(afterPruning.docs, redirects.docs)
  for (const path of ['/tour/old', '/tour/new']) {
    assert.deepEqual(await resolve(path), { action: 'redirect', target: '/tour/final' })
  }
  assert.deepEqual(await resolve('/tour/final'), { action: 'none' })
  console.log('PASS: durable ownership survived real Page/Tour version pruning and ordinary republish')

  // A retained foreign draft is enough to reserve a path, even if no current Page has it.
  const foreignSite = await payload.create({ collection: 'sites', data: {
    code: 'wings-go', name: 'Other', primaryDomain: 'wingsgo.vn', defaultLocale: 'vi', supportedLocales: ['vi'],
  } })
  const foreignPage = await payload.create({ collection: 'pages', data: {
    site: foreignSite.id, pathname: '/tour/occupied', slug: 'occupied', _status: 'draft',
  } as never })
  await payload.update({ collection: 'pages', id: foreignPage.id, data: { pathname: '/tour/moved' } })
  const collision = await transaction()
  await assert.rejects(prepareWingSideTourRedirect(collision, { ...input, from: null, to: '/tour/occupied' }), {
    code: 'redirect_conflict',
  })
  await finish(collision, false)
  console.log('PASS: retained foreign draft history blocks target reuse')
  console.log(JSON.stringify({ at: new Date().toISOString(), result: 'PASS', database: connection.pathname }))
} finally {
  for (const id of activeTransactions) await payload.db.rollbackTransaction(id)
  await payload.destroy()
}
