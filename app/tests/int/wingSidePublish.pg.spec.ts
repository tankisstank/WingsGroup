import { randomUUID } from 'node:crypto'

import type { CollectionAfterChangeHook, Payload } from 'payload'
import type { Page, Site, TourProduct, User } from '@/payload-types'
import type { WingSidePublication } from '@/tours/wingSidePublish'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

// Run in a dedicated Vitest worker with include: ['tests/int/wingSidePublish.pg.spec.ts'].
// The normal test:int runner substitutes SQLite and does not discover *.pg.spec.ts.
// Opt in with US110_PG_TEST=true and US110_PG_DATABASE_URL pointing at an existing,
// disposable 127.0.0.1 database named us110_wingside_publish_test_<run>.
// No dotenv, shared fixtures, database reset, or schema deletion is used here.
const enabled = process.env.US110_PG_TEST === 'true'
const context = { disableRevalidate: true }
const schemaName = `us110_${randomUUID().replaceAll('-', '')}`
type Pair = { tourID: number; pageID: number; locale: 'en' | 'vi' }

function guardedTarget(value: string | undefined): string {
  const message = 'Requires an explicit disposable local US110 PostgreSQL test target.'
  let target: URL
  try {
    target = new URL(value || '')
  } catch {
    throw new Error(message)
  }
  if (
    !['postgres:', 'postgresql:'].includes(target.protocol) ||
    target.hostname !== '127.0.0.1' ||
    !target.port ||
    !/^\/us110_wingside_publish_test_[a-z0-9_]+$/.test(target.pathname) ||
    target.search || target.hash
  ) {
    throw new Error(message)
  }
  return target.href
}

describe('WingSide PostgreSQL target guard (no database connection)', () => {
  it.each([
    undefined,
    '',
    'file:./local.db',
    'postgres://127.0.0.1:5432/production',
    'postgres://example.invalid:5432/us110_wingside_publish_test_run',
    'postgres://127.0.0.1/us110_wingside_publish_test_run',
    'postgres://127.0.0.1:5432/us110_wingside_publish_test_run?host=example.invalid',
    'postgres://127.0.0.1:5432/us110_wingside_publish_test_run#fragment',
  ])('rejects unsafe or missing target %#', (target) => {
    expect(() => guardedTarget(target)).toThrow('explicit disposable local')
  })

  it('accepts only an explicit loopback test database', () => {
    const target = 'postgresql://127.0.0.1:55432/us110_wingside_publish_test_run'
    expect(guardedTarget(target)).toBe(target)
  })
})

describe.skipIf(!enabled).sequential('WingSide atomic publication — real Payload / PostgreSQL', () => {
  let payload: Payload
  let site: Site
  let otherSite: Site
  let parent: Page
  let admin: User
  let editor: User
  let secondEditor: User
  let createLocalReq: typeof import('payload')['createLocalReq']
  let publishWingSideTour: typeof import('@/tours/wingSidePublish')['publishWingSideTour']
  let createLayoutPresetData: typeof import('@/utilities/layoutPresets')['createLayoutPresetData']

  const request = async (user: User | null = editor, locale: WingSidePublication['locale'] = 'en') =>
    createLocalReq({ user: user ?? undefined, locale, context: { ...context } }, payload)

  beforeAll(async () => {
    // Guard before importing app config: it can initialize a database adapter.
    const target = guardedTarget(process.env.US110_PG_DATABASE_URL)
    vi.stubEnv('DATABASE_URL', target)
    vi.stubEnv('PAYLOAD_SECRET', 'us110-disposable-test-secret-not-for-production')
    vi.stubEnv('PAYLOAD_DB_PUSH', 'true')
    vi.stubEnv('PAYLOAD_IMPORT_ORIGINALS_ONLY', 'true')
    for (const key of ['SMTP_HOST', 'REDIS_URL', 'E09_PREVIEW_STORE_URL', 'E09_PREVIEW_STORE_TOKEN']) {
      vi.stubEnv(key, '')
    }
    const payloadModule = await import('payload')
    const { postgresAdapter } = await import('@payloadcms/db-postgres')
    const base = await (await import('@payload-config')).default
    createLocalReq = payloadModule.createLocalReq
    ;({ publishWingSideTour } = await import('@/tours/wingSidePublish'))
    ;({ createLayoutPresetData } = await import('@/utilities/layoutPresets'))
    payload = new payloadModule.BasePayload()
    await payload.init({
      config: {
        ...base,
        db: {
          ...postgresAdapter({
            pool: {
              connectionString: target, max: 6, connectionTimeoutMillis: 5000,
              options: `-c search_path=${schemaName},public`,
            },
            schemaName,
            disableCreateDatabase: true,
            push: true,
          }),
          allowIDOnCreate: false,
          name: 'postgres',
        },
        onInit: async () => {},
        typescript: { ...base.typescript, autoGenerate: false },
        admin: {
          ...base.admin,
          importMap: { ...base.admin.importMap, autoGenerate: false },
        },
      },
    })
    expect(payload.db.packageName).toContain('db-postgres')
    expect(payload.db.schemaName).toBe(schemaName)
    admin = await payload.create({
      collection: 'users',
      data: { email: `${randomUUID()}@example.invalid`, password: randomUUID(), role: 'super-admin' },
    })
    const adminReq = await request(admin)
    site = await payload.create({
      collection: 'sites', req: adminReq,
      data: {
        name: 'US110 WingSide', code: 'wing-side', primaryDomain: 'wingside.example.invalid',
        defaultLocale: 'en', supportedLocales: ['en', 'vi'], isActive: true,
      },
    })
    otherSite = await payload.create({
      collection: 'sites', req: await request(admin),
      data: {
        name: 'US110 other tenant', code: 'wings-go', primaryDomain: 'other.example.invalid',
        defaultLocale: 'en', supportedLocales: ['en', 'vi'], isActive: true,
      },
    })
    const makeEditor = () => payload.create({
      collection: 'users',
      data: {
        email: `${randomUUID()}@example.invalid`, password: randomUUID(), role: 'editor', sites: [site.id],
      },
    })
    editor = await makeEditor()
    secondEditor = await makeEditor()
    parent = await page('tour', 'en', site.id)
    expect(parent._status).toBe('draft')
  }, 180_000)

  afterAll(async () => {
    try {
      await payload?.destroy()
    } finally {
      vi.unstubAllEnvs()
    }
    // Keep the run-owned schema for inspection; the caller disposes of its database.
  })

  async function page(slug: string, locale: Pair['locale'], siteID = site.id, parentID?: number) {
    const preset = createLayoutPresetData('tour-conversion', { title: `Page ${slug}` })
    return payload.create({
      collection: 'pages', req: await request(admin, locale), locale, draft: true,
      data: {
        ...(preset as Pick<Page, 'hero' | 'layout'>),
        title: `Page ${slug}`, site: siteID, slug, parentPage: parentID,
        layoutPresetKey: 'tour-conversion', _status: 'draft',
      },
    })
  }

  async function fixture(locale: Pair['locale'] = 'en'): Promise<Pair> {
    const slug = `us110-${randomUUID()}`
    const wrapper = await page(slug, locale, site.id, parent.id)
    const tour = await payload.create({
      collection: 'tour-products', req: await request(admin, locale), locale, draft: true,
      data: {
        site: site.id, title: `Tour ${slug}`, slug, wrapperPage: wrapper.id,
        market: 'vietnam', durationDays: 2, durationNights: 1,
        summary: 'Disposable integration fixture; no departures required for WingSide.',
        itineraryDays: [{ dayNumber: 1, title: 'Arrival', summary: 'Independent test itinerary.' }],
        _status: 'draft',
      },
    })
    return { tourID: tour.id, pageID: wrapper.id, locale }
  }

  async function revisions(pair: Pair): Promise<WingSidePublication> {
    const options = { depth: 0, draft: true, locale: pair.locale, fallbackLocale: false as const }
    const tour = await payload.findByID({ ...options, collection: 'tour-products', id: pair.tourID })
    const wrapper = await payload.findByID({ ...options, collection: 'pages', id: pair.pageID })
    return { ...pair, tourUpdatedAt: tour.updatedAt, pageUpdatedAt: wrapper.updatedAt, syncPath: false }
  }

  const publish = async (pair: Pair, input?: WingSidePublication, user = editor) =>
    publishWingSideTour(await request(user, pair.locale), input ?? await revisions(pair))

  async function saveTour(pair: Pair, data: Partial<TourProduct>) {
    return payload.update({
      collection: 'tour-products', id: pair.tourID, req: await request(admin, pair.locale),
      locale: pair.locale, draft: true, data: { ...data, _status: 'draft' },
    })
  }

  async function savePage(pair: Pair, data: Partial<Page>) {
    return payload.update({
      collection: 'pages', id: pair.pageID, req: await request(admin, pair.locale),
      locale: pair.locale, draft: true, data: { ...data, _status: 'draft' },
    })
  }

  async function legacyDraft(pair: Pair, data: Partial<TourProduct>) {
    // Only the isolated historical fixture bypasses today's relationship validation.
    await saveTour(pair, {})
    const latest = await payload.findVersions({
      collection: 'tour-products', where: { parent: { equals: pair.tourID } },
      depth: 0, limit: 1, sort: '-id', locale: pair.locale,
    })
    await payload.db.updateVersion({
      collection: 'tour-products', id: latest.docs[0].id,
      versionData: { version: data },
    })
  }

  async function versions(collection: 'pages' | 'tour-products', id: number, locale: Pair['locale']) {
    const result = await payload.findVersions({
      collection, depth: 0, locale, fallbackLocale: false, pagination: false, limit: 0,
      sort: 'id', where: { parent: { equals: id } },
    })
    return result.docs
  }

  async function redirects() {
    return (await payload.find({
      collection: 'redirects', depth: 0, pagination: false, limit: 0, sort: 'id',
    })).docs
  }

  async function live(pair: Pair) {
    const options = {
      depth: 0, draft: false, locale: pair.locale, fallbackLocale: false as const,
      overrideAccess: false, req: await request(null, pair.locale),
    }
    const tours = await payload.find({
      ...options, collection: 'tour-products',
      where: { and: [{ id: { equals: pair.tourID } }, { _status: { equals: 'published' } }] },
    })
    const pages = await payload.find({
      ...options, collection: 'pages',
      where: { and: [{ id: { equals: pair.pageID } }, { _status: { equals: 'published' } }] },
    })
    return { tours: tours.docs, pages: pages.docs }
  }

  async function snapshot(pair: Pair) {
    return {
      live: await live(pair),
      tours: await versions('tour-products', pair.tourID, pair.locale),
      pages: await versions('pages', pair.pageID, pair.locale),
      redirects: await redirects(),
    }
  }

  async function renamedDraft(pair: Pair) {
    await publish(pair)
    const previous = await live(pair)
    const slug = `renamed-${randomUUID()}`
    await saveTour(pair, { slug, title: 'Changed tour draft' })
    await savePage(pair, { title: 'Changed page draft' })
    return { slug, oldPath: previous.pages[0].pathname! }
  }

  async function race(inputs: WingSidePublication[]) {
    const original = payload.db.beginTransaction.bind(payload.db)
    let arrivals = 0
    let release!: () => void
    const barrier = new Promise<void>((resolve) => { release = resolve })
    const timer = setTimeout(release, 3000)
    const begin = vi.spyOn(payload.db, 'beginTransaction').mockImplementation(async (...args) => {
      const transactionID = await original(...args)
      arrivals += 1
      if (arrivals === inputs.length) release()
      await barrier
      return transactionID
    })
    try {
      const requests = await Promise.all(inputs.map((input, index) =>
        request(index === 0 ? editor : secondEditor, input.locale)))
      const outcomes = await Promise.allSettled(inputs.map((input, index) =>
        publishWingSideTour(requests[index], input)))
      expect(arrivals).toBeGreaterThanOrEqual(inputs.length)
      return outcomes
    } finally {
      clearTimeout(timer)
      release()
      begin.mockRestore()
    }
  }

  it.each(['en', 'vi'] as const)('publishes both %s drafts with a draft Tours parent, without departures', async (locale) => {
    const pair = await fixture(locale)
    expect(await live(pair)).toEqual({ tours: [], pages: [] })
    const beforeRedirects = await redirects()
    const result = await publish(pair)
    const published = await live(pair)
    expect(published.tours).toHaveLength(1)
    expect(published.pages).toHaveLength(1)
    expect(published.tours[0]).toMatchObject({ wrapperPage: pair.pageID, _status: 'published' })
    expect(published.pages[0].pathname).toBe(`/tour/${published.tours[0].slug}`)
    expect(result.pathname).toBe(published.pages[0].pathname)
    expect(await redirects()).toEqual(beforeRedirects)
  })

  it('allows one editor to publish the same revisions; the loser receives 409', async () => {
    const pair = await fixture()
    const input = await revisions(pair)
    const beforeRedirects = await redirects()
    const outcomes = await race([input, input])
    expect(outcomes.filter((outcome) => outcome.status === 'fulfilled')).toHaveLength(1)
    const rejected = outcomes.find((outcome) => outcome.status === 'rejected')
    expect(rejected).toMatchObject({ reason: { status: 409 } })
    expect((await live(pair)).pages).toHaveLength(1)
    expect((await live(pair)).tours).toHaveLength(1)
    expect(await redirects()).toEqual(beforeRedirects)
  })

  it('allows at most one slug claimant and keeps every rejected public pair untouched', async () => {
    const pairs = [await fixture(), await fixture()]
    const sharedSlug = `contended-${randomUUID()}`
    for (const pair of pairs) {
      await publish(pair)
      await legacyDraft(pair, { slug: sharedSlug })
    }
    const before = await Promise.all(pairs.map(snapshot))
    const outcomes = await race(await Promise.all(pairs.map(revisions)))
    const winners = outcomes.filter((outcome) => outcome.status === 'fulfilled')
    expect(winners.length).toBeLessThanOrEqual(1)
    // Conservative rejection of both conflicting saved drafts is also safe.
    for (const [index, outcome] of outcomes.entries()) {
      const after = await snapshot(pairs[index])
      if (outcome.status === 'rejected') {
        expect(outcome.reason).toMatchObject({ status: 409 })
        expect(after.live).toEqual(before[index].live)
        expect(after.pages).toEqual(before[index].pages)
        expect(after.tours).toEqual(before[index].tours)
      } else {
        expect(after.live.pages[0].pathname).toBe(`/tour/${sharedSlug}`)
        expect(after.live.tours[0].slug).toBe(sharedSlug)
      }
    }
    const added = (await redirects()).filter((redirect) => !before[0].redirects.some((old) => old.id === redirect.id))
    expect(added).toHaveLength(winners.length)
    if (winners.length) {
      const winner = outcomes.findIndex((outcome) => outcome.status === 'fulfilled')
      expect(added[0]).toMatchObject({ from: before[winner].live.pages[0].pathname, type: '301' })
    }
  })

  it('rejects a Page edited after the editor read it and preserves that newer draft', async () => {
    const pair = await fixture()
    await renamedDraft(pair)
    const input = await revisions(pair)
    const newer = await savePage(pair, { title: 'Another editor saved this draft' })
    expect(newer.updatedAt).not.toBe(input.pageUpdatedAt)
    const before = await snapshot(pair)
    await expect(publish(pair, input)).rejects.toMatchObject({ status: 409 })
    expect(await snapshot(pair)).toEqual(before)
    const draft = await payload.findByID({
      collection: 'pages', id: pair.pageID, draft: true, locale: pair.locale, fallbackLocale: false,
    })
    expect(draft.title).toBe(newer.title)
    expect(draft.updatedAt).toBe(newer.updatedAt)
  })

  it('rejects a wrapper from another site without publishing either tenant', async () => {
    const pair = await fixture()
    await publish(pair)
    const wrongPage = await page(`foreign-${randomUUID()}`, pair.locale, otherSite.id)
    await legacyDraft(pair, { wrapperPage: wrongPage.id })
    const foreignPair = { ...pair, pageID: wrongPage.id }
    const before = await snapshot(pair)
    const foreignBefore = await snapshot(foreignPair)
    await expect(publish(foreignPair, undefined, admin)).rejects.toMatchObject({ status: 422 })
    expect(await snapshot(pair)).toEqual(before)
    expect(await snapshot(foreignPair)).toEqual(foreignBefore)
  })

  it('rejects a wrapper already owned by another tour without changing the owner', async () => {
    const owner = await fixture()
    await publish(owner)
    const contender = await fixture()
    await legacyDraft(contender, { wrapperPage: owner.pageID })
    const beforeOwner = await snapshot(owner)
    const beforeContender = await snapshot(contender)
    await expect(publish({ ...contender, pageID: owner.pageID })).rejects.toMatchObject({ status: 409 })
    expect(await snapshot(owner)).toEqual(beforeOwner)
    expect(await snapshot(contender)).toEqual(beforeContender)
  })

  it('rejects anonymous publication without changing public versions or redirects', async () => {
    const pair = await fixture()
    await renamedDraft(pair)
    const before = await snapshot(pair)
    await expect(publishWingSideTour(await request(null), await revisions(pair)))
      .rejects.toMatchObject({ status: 403 })
    expect(await snapshot(pair)).toEqual(before)
  })

  it.each(['pages', 'tour-products'] as const)('honors denied update permission on %s', async (collection) => {
    const pair = await fixture()
    await renamedDraft(pair)
    const before = await snapshot(pair)
    const access = payload.collections[collection].config.access
    const original = access.update
    // Exercise Payload's actual access evaluation, not a mocked permission result.
    access.update = (args) => args.req.user?.id === editor.id ? false : original(args)
    try {
      await expect(publish(pair)).rejects.toMatchObject({ status: 403 })
    } finally {
      access.update = original
    }
    expect(await snapshot(pair)).toEqual(before)
  })

  it.each(['pages', 'tour-products'] as const)('honors denied _status field permission on %s', async (collection) => {
    const pair = await fixture()
    await renamedDraft(pair)
    const before = await snapshot(pair)
    const field = payload.collections[collection].config.flattenedFields.find((item) => item.name === '_status')
    if (!field || field.type !== 'select') throw new Error('Payload must expose its _status select field.')
    const original = field.access
    field.access = {
      ...original,
      update: (args) => args.req.user?.id === editor.id ? false : (original?.update?.(args) ?? true),
    }
    try {
      await expect(publish(pair)).rejects.toMatchObject({ status: 403 })
    } finally {
      field.access = original
    }
    expect(await snapshot(pair)).toEqual(before)
  })

  it('rolls back a real Page write, its version and the rename redirect when a later hook fails', async () => {
    const pair = await fixture()
    const { slug, oldPath } = await renamedDraft(pair)
    const input = await revisions(pair)
    const before = await snapshot(pair)
    let observedFirstWrite = false
    const injectedFailure = new Error('US110 failure after persisted Page write')
    const hook: CollectionAfterChangeHook = async ({ doc, req }) => {
      if (doc.id !== pair.pageID || doc._status !== 'published') return doc
      expect(await req.transactionID).toBeDefined()
      const written = await payload.findByID({
        collection: 'pages', id: pair.pageID, req, depth: 0, draft: false, locale: pair.locale,
      })
      expect(written.pathname).toBe(`/tour/${slug}`)
      expect(written.title).toBe('Changed page draft')
      const pendingRedirects = await payload.find({
        collection: 'redirects', req, depth: 0, where: { from: { equals: oldPath } },
      })
      expect(pendingRedirects.docs).toHaveLength(1)
      observedFirstWrite = true
      throw injectedFailure
    }
    const hooks = payload.collections.pages.config.hooks
    const original = hooks.afterChange
    hooks.afterChange = [...original, hook]
    try {
      await expect(publish(pair, input)).rejects.toThrow(injectedFailure.message)
    } finally {
      hooks.afterChange = original
    }
    expect(observedFirstWrite).toBe(true)
    expect(await snapshot(pair)).toEqual(before)
    // The same draft revisions remain usable after rollback, proving the lock was released.
    await publish(pair, input)
    expect((await live(pair)).pages[0].pathname).toBe(`/tour/${slug}`)
  })

  it('keeps an unchanged published Page version when only the Tour draft changes', async () => {
    const pair = await fixture()
    await publish(pair)
    await saveTour(pair, { title: 'Tour-only editorial change' })
    const before = await snapshot(pair)
    await publish(pair)
    const after = await snapshot(pair)
    expect(after.live.tours[0].title).toBe('Tour-only editorial change')
    expect(after.live.pages).toEqual(before.live.pages)
    expect(after.pages).toEqual(before.pages)
    expect(after.redirects).toEqual(before.redirects)
  })

  it('recovers a lost commit response by readback; retries add no versions or redirects', async () => {
    const pair = await fixture()
    const { slug, oldPath } = await renamedDraft(pair)
    const input = await revisions(pair)
    const redirectsBefore = await redirects()
    // Intentionally discard the response, as if the network failed after commit.
    await publish(pair, input)
    const committed = await snapshot(pair)
    expect(committed.live.tours[0]).toMatchObject({ slug, wrapperPage: pair.pageID, _status: 'published' })
    expect(committed.live.pages[0]).toMatchObject({ id: pair.pageID, pathname: `/tour/${slug}`, _status: 'published' })
    const added = committed.redirects.filter((redirect) => !redirectsBefore.some((old) => old.id === redirect.id))
    expect(added).toHaveLength(1)
    expect(added[0]).toMatchObject({
      from: oldPath, type: '301',
      to: { type: 'reference', reference: { relationTo: 'pages', value: pair.pageID } },
    })
    await expect(publish(pair, input)).rejects.toMatchObject({ status: 409 })
    expect(await snapshot(pair)).toEqual(committed)
    await publish(pair, await revisions(pair))
    expect(await snapshot(pair)).toEqual(committed)
  })
})
