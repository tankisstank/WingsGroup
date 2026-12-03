import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

import type { Payload } from 'payload'
import type { Page, TourProduct } from '../../src/payload-types'

/**
 * Run only against a fresh, migrated PostgreSQL database named us110_e2e_<hex>.
 * Do not use the phase-1 seeder (this fixture owns its tenants and draft /tour hub).
 * Set US110_E2E_ISOLATED=true and US110_DATABASE_URL=DATABASE_URL explicitly;
 * PLAYWRIGHT_BASE_URL and NEXT_PUBLIC_SERVER_URL must name the same local server.
 * Run Playwright directly, not run-phase1-e2e.mjs. The caller owns the disposable
 * database/container lifecycle. close() only disconnects, preserving failure evidence.
 * Importing this module, listing tests, and selfCheckUS110Isolation never connect.
 */
export function assertUS110Isolation(environment: Readonly<Record<string, string | undefined>> = process.env) {
  assert.equal(environment.US110_E2E_ISOLATED, 'true', 'US110 requires explicit isolation opt-in')
  assert.ok(environment.DATABASE_URL, 'US110 requires DATABASE_URL')
  assert.equal(environment.US110_DATABASE_URL, environment.DATABASE_URL, 'US110 database confirmation mismatch')
  const database = new URL(environment.DATABASE_URL)
  assert.ok(['postgres:', 'postgresql:'].includes(database.protocol), 'US110 requires PostgreSQL')
  assert.equal(database.hostname, '127.0.0.1', 'US110 database must be loopback')
  assert.match(database.pathname, /^\/us110_e2e_[a-f0-9]{8,32}$/, 'US110 requires a uniquely named disposable database')
  assert.equal(database.search, '', 'US110 does not accept database connection overrides')
  assert.equal(database.hash, '')
  assert.equal(environment.PAYLOAD_DB_PUSH, 'false', 'Apply committed migrations before US110')
  assert.notEqual(environment.NODE_ENV, 'production')
  assert.ok(!environment.REDIS_URL, 'US110 must not invalidate a shared Redis cache')
  assert.ok(!environment.E09_PREVIEW_STORE_URL, 'US110 cannot use the SQLite preview store')
  assert.notEqual(environment.PLAYWRIGHT_REUSE_EXISTING_SERVER, 'true', 'US110 must not reuse a shared server')
  assert.ok(environment.PLAYWRIGHT_BASE_URL, 'US110 requires an explicit local application URL')
  const server = new URL(environment.PLAYWRIGHT_BASE_URL)
  assert.equal(server.protocol, 'http:')
  assert.equal(server.hostname, '127.0.0.1', 'US110 browser must stay on loopback')
  assert.ok(server.port, 'US110 requires an explicit application port')
  assert.equal(server.pathname, '/')
  assert.equal(server.search + server.hash + server.username + server.password, '')
  assert.equal(environment.NEXT_PUBLIC_SERVER_URL, server.origin, 'US110 application origin mismatch')
  return { baseURL: server.origin, databaseName: database.pathname.slice(1) }
}

export function selfCheckUS110Isolation() {
  const safe: Record<string, string | undefined> = {
    US110_E2E_ISOLATED: 'true',
    DATABASE_URL: 'postgresql://fixture:fixture@127.0.0.1:15432/us110_e2e_1234abcd',
    US110_DATABASE_URL: 'postgresql://fixture:fixture@127.0.0.1:15432/us110_e2e_1234abcd',
    PAYLOAD_DB_PUSH: 'false',
    PLAYWRIGHT_BASE_URL: 'http://127.0.0.1:3110',
    NEXT_PUBLIC_SERVER_URL: 'http://127.0.0.1:3110',
  }
  assert.equal(assertUS110Isolation(safe).databaseName, 'us110_e2e_1234abcd')
  for (const databaseURL of [
    'file:payload.db',
    'postgresql://fixture:fixture@db.example.invalid/us110_e2e_1234abcd',
    'postgresql://fixture:fixture@127.0.0.1/wingstravel',
    'postgresql://fixture:fixture@127.0.0.1/wingstravel_e2e',
    `${safe.DATABASE_URL}?host=remote.example.invalid`,
  ]) {
    assert.throws(() => assertUS110Isolation({
      ...safe,
      DATABASE_URL: databaseURL,
      US110_DATABASE_URL: databaseURL,
    }))
  }
  for (const override of [
    { US110_E2E_ISOLATED: undefined },
    { US110_DATABASE_URL: undefined },
    { PAYLOAD_DB_PUSH: 'true' },
    { NODE_ENV: 'production' },
    { REDIS_URL: 'redis://127.0.0.1:6379' },
    { E09_PREVIEW_STORE_URL: 'http://127.0.0.1:9999' },
    { PLAYWRIGHT_REUSE_EXISTING_SERVER: 'true' },
    { PLAYWRIGHT_BASE_URL: 'https://wingside.vn' },
    { NEXT_PUBLIC_SERVER_URL: 'https://wingside.vn' },
  ]) {
    assert.throws(() => assertUS110Isolation({ ...safe, ...override }))
  }
}

export const us110TourInput = (slug: string) => ({
  slug,
  title: `US110 English journey ${slug}`,
  summary: 'A synthetic English journey for the isolated editor acceptance test.',
  dayTitle: 'Hanoi old quarter walk',
  daySummary: 'Meet the local guide and explore the old quarter on foot.',
})

export type US110Pair = { tour: TourProduct; page: Page | null }

export async function readUS110Pair(payload: Payload, tourID: number, draft = false): Promise<US110Pair> {
  const options = { depth: 0, draft, locale: 'en', fallbackLocale: false, overrideAccess: true } as const
  const tour = await payload.findByID({ ...options, collection: 'tour-products', id: tourID })
  const pageID = typeof tour.wrapperPage === 'object' ? tour.wrapperPage?.id : tour.wrapperPage
  const page = pageID ? await payload.findByID({ ...options, collection: 'pages', id: pageID }) : null
  return { tour, page }
}

export async function createUS110Fixtures() {
  const target = assertUS110Isolation()
  const { getPayload } = await import('payload')
  const { default: configPromise } = await import('../../src/payload.config')
  const { createLayoutPresetData } = await import('../../src/utilities/layoutPresets')
  const config = await configPromise
  const payload = await getPayload({
    config: {
      ...config,
      typescript: { ...config.typescript, autoGenerate: false },
      admin: {
        ...config.admin,
        importMap: { ...config.admin.importMap, autoGenerate: false },
      },
    },
  })
  const context = { seed: true, disableRevalidate: true }
  const options = { context, locale: 'en', overrideAccess: true } as const
  try {
    assert.equal(payload.db.packageName, '@payloadcms/db-postgres')
    for (const collection of ['sites', 'users', 'pages', 'tour-products', 'redirects'] as const) {
      const existing = await payload.count({ collection, overrideAccess: true })
      assert.equal(existing.totalDocs, 0, `US110 refuses a non-empty ${collection} collection; use a fresh database`)
    }
    const site = await payload.create({
      ...options,
      collection: 'sites',
      data: {
        name: 'US110 WingSide',
        code: 'wing-side',
        primaryDomain: 'wingside.us110.test',
        defaultLocale: 'en',
        supportedLocales: ['en', 'vi'],
        isActive: true,
      },
    })
    const otherSite = await payload.create({
      ...options,
      collection: 'sites',
      data: {
        name: 'US110 WingsGo',
        code: 'wings-go',
        primaryDomain: 'wingsgo.us110.test',
        defaultLocale: 'en',
        supportedLocales: ['en', 'vi'],
        isActive: true,
      },
    })
    for (const tenant of [site, otherSite]) {
      await payload.create({
        ...options,
        collection: 'site-settings',
        data: {
          site: tenant.id,
          siteName: tenant.name,
          branding: { themeKey: tenant.code === 'wing-side' ? 'wings-side' : 'wings-go' },
          supportEmail: 'support@us110.invalid',
        },
      })
    }
    const editor = {
      email: `us110-editor-${randomUUID()}@example.invalid`,
      password: `US110-${randomUUID()}!`,
    }
    const user = await payload.create({
      ...options,
      collection: 'users',
      data: { ...editor, name: 'US110 scoped editor', role: 'editor', sites: [site.id, otherSite.id] },
    })
    assert.equal(user.role, 'editor')

    const createPage = async (
      slug: string,
      status: 'draft' | 'published' = 'draft',
      siteID = site.id,
      parentID?: number,
      pathname = `/tour/${slug}`,
    ) => payload.create({
      ...options,
      collection: 'pages',
      draft: status === 'draft',
      data: {
        ...createLayoutPresetData('tour-conversion', { title: `US110 page ${slug}` }),
        title: `US110 page ${slug}`,
        site: siteID,
        slug,
        pathname,
        parentPage: parentID,
        layoutPresetKey: 'tour-conversion',
        _status: status,
      } as Omit<Page, 'id' | 'createdAt' | 'updatedAt'>,
    })
    const parent = await createPage('tour', 'draft', site.id, undefined, '/tour')
    const otherParent = await createPage('us110-wingsgo-tour', 'draft', otherSite.id, undefined, '/tour')
    const createPair = async (
      slug: string,
      tourStatus: 'draft' | 'published',
      pageStatus?: 'draft' | 'published',
      pageSlug = slug,
      siteID = site.id,
      parentID = parent.id,
    ): Promise<US110Pair> => {
      const input = us110TourInput(slug)
      const page = pageStatus
        ? await createPage(pageSlug, pageStatus, siteID, parentID, `/tour/${slug}`)
        : null
      const tour = await payload.create({
        ...options,
        collection: 'tour-products',
        draft: tourStatus === 'draft',
        data: {
          title: input.title,
          slug,
          site: siteID,
          wrapperPage: page?.id,
          market: 'vietnam',
          tourType: 'private',
          durationDays: 1,
          durationNights: 0,
          summary: input.summary,
          itineraryDays: [{ dayNumber: 1, title: input.dayTitle, summary: input.daySummary }],
          primaryCTA: { mode: 'inquiry' },
          bcfg: { template: 'dense-retail-default', ctaStyle: 'inquiry' },
          _status: tourStatus,
        },
      })
      return { tour, page }
    }
    const noPage = await createPair('us110-no-page', 'draft')
    const draftPage = await createPair('us110-draft-page', 'draft', 'draft')
    const pageOnlyPublished = await createPair('us110-page-only-published', 'draft', 'published')
    const published = await createPair('us110-published', 'published', 'published')
    const legacyCorrect = await createPair('us110-legacy-correct', 'published', 'published', 'wings-side-us110-legacy-correct')
    const legacyWrong = await createPair('us110-legacy-wrong', 'published', 'published')
    assert.ok(legacyWrong.page)
    const legacyPath = '/tour/wings-side-us110-legacy-wrong'
    // Historical invalid data cannot be manufactured through today's publication validators.
    await payload.db.updateOne({
      collection: 'pages',
      id: legacyWrong.page.id,
      data: { pathname: legacyPath },
    })
    const versions = await payload.findVersions({
      collection: 'pages',
      where: { parent: { equals: legacyWrong.page.id } },
      limit: 100,
      depth: 0,
      overrideAccess: true,
    })
    assert.ok(versions.docs.length)
    for (const version of versions.docs) {
      await payload.db.updateVersion({
        collection: 'pages',
        id: version.id,
        versionData: { version: { pathname: legacyPath } },
      })
    }
    const legacyBaseline = await readUS110Pair(payload, legacyWrong.tour.id)
    assert.equal(legacyBaseline.page?.pathname, legacyPath)
    assert.equal((await readUS110Pair(payload, legacyWrong.tour.id, true)).page?.pathname, legacyPath)
    const selectablePage = await createPage('us110-select-existing', 'draft', site.id, parent.id)
    const foreignPage = await createPage('us110-foreign-page', 'draft', otherSite.id, otherParent.id)
    const normalPage = await createPage('us110-normal-page', 'published', site.id, undefined, '/us110-normal-page')
    const wingsGo = await createPair('us110-wingsgo-control', 'draft', undefined, undefined, otherSite.id, otherParent.id)
    const pairs = { noPage, draftPage, pageOnlyPublished, published, legacyCorrect, legacyWrong: legacyBaseline }
    const baseline = []
    for (const [name, pair] of Object.entries(pairs)) {
      const live = await readUS110Pair(payload, pair.tour.id)
      const tourVersions = await payload.findVersions({
        collection: 'tour-products',
        where: { and: [{ parent: { equals: pair.tour.id } }, { 'version._status': { equals: 'published' } }] },
        sort: '-updatedAt',
        limit: 1,
        overrideAccess: true,
      })
      const pageVersions = pair.page ? await payload.findVersions({
        collection: 'pages',
        where: { and: [{ parent: { equals: pair.page.id } }, { 'version._status': { equals: 'published' } }] },
        sort: '-updatedAt',
        limit: 1,
        overrideAccess: true,
      }) : null
      baseline.push({
        name,
        tourID: pair.tour.id,
        pageID: pair.page?.id ?? null,
        url: `${target.baseURL}/wing-side/tour/${pair.tour.slug}`,
        pagePathname: live.page?.pathname ?? null,
        tourStatus: live.tour._status,
        pageStatus: live.page?._status ?? null,
        publishedTourVersionID: tourVersions.docs[0]?.id ?? null,
        publishedPageVersionID: pageVersions?.docs[0]?.id ?? null,
        tourUpdatedAt: live.tour.updatedAt,
        pageUpdatedAt: live.page?.updatedAt ?? null,
      })
    }
    assert.equal(published.tour._status, 'published')
    assert.equal(parent._status, 'draft')
    assert.equal(pageOnlyPublished.tour._status, 'draft')
    assert.equal(pageOnlyPublished.page?._status, 'published')
    return {
      ...target,
      payload,
      editor,
      editorID: user.id,
      site,
      otherSite,
      parent,
      pairs,
      selectablePage,
      foreignPage,
      normalPage,
      wingsGo,
      baseline,
      close: () => payload.destroy(),
    }
  } catch (error) {
    await payload.destroy()
    throw error
  }
}

export type US110Fixtures = Awaited<ReturnType<typeof createUS110Fixtures>>
