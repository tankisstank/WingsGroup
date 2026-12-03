import type { Payload, PayloadRequest } from 'payload'
import { describe, expect, it, vi } from 'vitest'

import { prepareWingSideTourRedirect } from '@/tours/wingSideTourRedirect'
import { resolvePublicTourRoute } from '@/tours/publicTourRoute'

type Doc = Record<string, any>

const at = (document: Doc, path: string): any =>
  path.split('.').reduce((value, key) => value?.[key], document)

const matches = (document: Doc, where: Doc): boolean =>
  Object.entries(where).every(([key, predicate]) => {
    if (key === 'and') return predicate.every((entry: Doc) => matches(document, entry))
    if (key === 'or') return predicate.some((entry: Doc) => matches(document, entry))
    const value = at(document, key)
    if ('exists' in predicate) return (value != null) === predicate.exists
    if ('in' in predicate) return predicate.in.map(String).includes(String(value))
    return value != null && String(value) === String(predicate.equals)
  })

const input = { siteID: 3, tourID: 48, pageID: 90, from: '/tour/old', to: '/tour/new' }
const custom = (from: string, to: string): Doc => ({
  id: from, from, type: '301', to: { type: 'custom', url: to },
})
const reference = (from: string): Doc => ({
  id: from, from, type: '301', to: { type: 'reference', reference: { relationTo: 'pages', value: 90 } },
})

function fixture() {
  const data: Record<string, Doc[]> = {
    sites: [{ id: 3, code: 'wing-side', isActive: true, primaryDomain: 'wingside.vn', supportedLocales: ['en'], defaultLocale: 'en' }],
    pages: [{ id: 90, site: 3, pathname: '/tour/old', _status: 'published' }],
    'tour-products': [{ id: 48, site: 3, slug: 'old', wrapperPage: 90, title: 'Tour', _status: 'published' }],
    redirects: [],
    'payload-kv': [],
  }
  const versions: Record<string, Doc[]> = { pages: [], 'tour-products': [] }
  const drafts: Record<string, Doc[]> = {}
  const history = (path: string) => {
    versions.pages.push({ parent: 90, version: { id: 90, site: 3, pathname: path, _status: 'published' } })
    versions['tour-products'].push({ parent: 48, version: {
      id: 48, site: 3, slug: path.slice('/tour/'.length), wrapperPage: 90, _status: 'published',
    } })
  }
  history('/tour/old')
  const payload = {
    collections: {},
    count: vi.fn(async (options: Doc) => ({
      totalDocs: data[options.collection].filter((document) => matches(document, options.where)).length,
    })),
    countVersions: vi.fn(async (options: Doc) => ({
      totalDocs: versions[options.collection].filter((document) => matches(document, options.where)).length,
    })),
    find: vi.fn(async (options: Doc) => ({
      docs: (options.draft ? drafts[options.collection] || data[options.collection] : data[options.collection])
        .filter((document) => matches(document, options.where)).slice(0, options.limit),
    })),
    findVersions: vi.fn(async (options: Doc) => ({
      docs: versions[options.collection].filter((document) => matches(document, options.where)).slice(0, options.limit),
    })),
    create: vi.fn(async (options: Doc) => {
      const collection = data[options.collection]
      const document = { id: collection.length + 1, ...options.data }
      collection.push(document)
      return document
    }),
    db: {
      packageName: '@payloadcms/db-postgres',
      name: 'postgres',
      sessions: { transaction: { db: {} } },
      execute: vi.fn(async (_options: Doc) => ({ rows: [{ isolation: 'read committed' }] })),
      beginTransaction: vi.fn(async () => 'transaction'),
      commitTransaction: vi.fn(),
      rollbackTransaction: vi.fn(),
    },
  }
  const req = { payload, transactionID: 'transaction', locale: 'en', context: {} } as unknown as PayloadRequest
  const publish = (path = '/tour/new') => {
    data.pages[0].pathname = path
    data['tour-products'][0].slug = path.slice('/tour/'.length)
    history(path)
  }
  const resolve = (path = '/tour/old') => resolvePublicTourRoute(
    payload as unknown as Payload,
    new Headers({ 'x-site-host': 'wingside.vn', 'x-public-path': path }),
    Date.now() + 5000,
  )
  return { data, versions, drafts, payload, req, history, publish, resolve }
}

describe('US110 WingSide redirect preparation', () => {
  it('allows this tour to have been saved as a draft before its wrapper was selected', async () => {
    const state = fixture()
    state.versions['tour-products'].push({ parent: 48, version: { site: 3, slug: 'old', _status: 'draft' } })
    await expect(prepareWingSideTourRedirect(state.req, input)).resolves.toBe(true)
    state.publish()
    await expect(state.resolve()).resolves.toEqual({ action: 'redirect', target: '/tour/new' })
  })
  it('locks before reads, writes a permanent Page reference, and leaves commit to the caller', async () => {
    const state = fixture()
    await expect(prepareWingSideTourRedirect(state.req, input)).resolves.toBe(true)
    expect(state.payload.db.execute.mock.calls[1][0].sql.queryChunks.flatMap((chunk: Doc) => chunk.value || []).join(''))
      .toContain('LOCK TABLE "redirects" IN SHARE ROW EXCLUSIVE MODE')
    expect(state.payload.db.execute.mock.invocationCallOrder[1]).toBeLessThan(state.payload.count.mock.invocationCallOrder[0])
    expect(state.payload.create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'redirects',
      req: state.req,
      context: { disableRevalidate: true },
      data: { from: '/tour/old', type: '301', to: { type: 'reference', reference: { relationTo: 'pages', value: 90 } } },
    }))
    expect(state.payload.create).toHaveBeenCalledTimes(2)
    expect(state.payload.create).toHaveBeenNthCalledWith(2, expect.objectContaining({
      collection: 'payload-kv',
      req: state.req,
      overrideAccess: true,
      data: {
        key: `wing-side:tour-redirect:${state.data.redirects[0].id}`,
        data: { from: input.from, siteID: input.siteID, pageID: input.pageID, tourID: input.tourID },
      },
    }))
    expect(typeof state.data.redirects[0].id).toBe('number')
    for (const [query] of state.payload.find.mock.calls) {
      expect(query.overrideAccess).toBe(query.collection === 'payload-kv')
      expect(query.req).toBe(state.req)
    }
    for (const [query] of [...state.payload.count.mock.calls, ...state.payload.countVersions.mock.calls]) {
      expect(query.req).toBe(state.req)
    }
    expect(state.payload.findVersions).not.toHaveBeenCalled()
    expect(state.payload.db.commitTransaction).not.toHaveBeenCalled()
  })

  it.each([null, '/tour/new'])('checks target without inserting on non-rename from=%s', async (from) => {
    const state = fixture()
    await expect(prepareWingSideTourRedirect(state.req, { ...input, from })).resolves.toBe(false)
    expect(state.payload.create).not.toHaveBeenCalled()
    state.data.redirects.push(custom('/tour/new', '/tour/elsewhere'))
    await expect(prepareWingSideTourRedirect(state.req, { ...input, from })).rejects.toMatchObject({ code: 'redirect_conflict' })
  })

  it.each(['sqlite', 'missing transaction', 'repeatable read', 'lock failure', 'foreign site'])('fails closed on %s', async (problem) => {
    const state = fixture()
    if (problem === 'sqlite') state.payload.db.packageName = '@payloadcms/db-sqlite'
    if (problem === 'missing transaction') state.req.transactionID = undefined
    if (problem === 'repeatable read') state.payload.db.execute.mockResolvedValue({ rows: [{ isolation: 'repeatable read' }] })
    if (problem === 'lock failure') state.payload.db.execute.mockRejectedValueOnce(new Error('lock unavailable'))
    if (problem === 'foreign site') state.data.sites[0].code = 'wings-go'
    await expect(prepareWingSideTourRedirect(state.req, input)).rejects.toThrow()
    expect(state.payload.create).not.toHaveBeenCalled()
  })

  it.each(['/tour/new/', '//evil.test', '/tour/%6eew', '/tour/new?x=1'])('rejects unsafe target %s', async (to) => {
    const state = fixture()
    await expect(prepareWingSideTourRedirect(state.req, { ...input, to })).rejects.toMatchObject({ status: 422 })
    expect(state.payload.db.execute).not.toHaveBeenCalled()
  })

  it.each(['pages', 'tour-products'])('rejects foreign current and historical %s owners at both ends', async (collection) => {
    for (const path of ['/tour/old', '/tour/new']) {
      for (const historical of [false, true]) {
        for (const site of [3, 4]) {
          const state = fixture()
          const document = collection === 'pages'
            ? { id: 999, site, pathname: path }
            : { id: 999, site, slug: path.slice('/tour/'.length), wrapperPage: 90 }
          if (historical) state.versions[collection].push({ parent: 999, version: document })
          else state.data[collection].push(document)
          await expect(prepareWingSideTourRedirect(state.req, input)).rejects.toMatchObject({ code: 'redirect_conflict' })
          expect(state.payload.create).not.toHaveBeenCalled()
        }
      }
    }
  })

  it.each(['pages', 'tour-products'])('requires retained published source provenance in %s', async (collection) => {
    for (const problem of ['missing', 'draft only', 'deleted parent']) {
      const state = fixture()
      if (problem === 'missing') state.versions[collection] = []
      if (problem === 'draft only') state.versions[collection][0].version._status = 'draft'
      if (problem === 'deleted parent') state.versions[collection][0].parent = null
      await expect(prepareWingSideTourRedirect(state.req, input)).rejects.toMatchObject({ code: 'redirect_conflict' })
    }
  })

  it('rejects historical reuse of the Page even under an unrelated slug', async () => {
    const state = fixture()
    state.versions['tour-products'].push({ parent: 77, version: { site: 3, slug: 'elsewhere', wrapperPage: 90 } })
    await expect(prepareWingSideTourRedirect(state.req, input)).rejects.toMatchObject({ code: 'redirect_conflict' })
  })

  it('accepts same-owner inbound chains and many stable references without rewriting them', async () => {
    const state = fixture()
    state.data.redirects.push(custom('/tour/first', '/tour/second'), custom('/tour/second', '/tour/old'))
    for (const path of ['/tour/first', '/tour/second', '/tour/previous-one', '/tour/previous-two', '/tour/previous-three']) {
      state.history(path)
      if (path.startsWith('/tour/previous')) state.data.redirects.push(reference(path))
    }
    const before = structuredClone(state.data.redirects)
    await expect(prepareWingSideTourRedirect(state.req, input)).resolves.toBe(true)
    expect(state.data.redirects.slice(0, before.length)).toEqual(before)
    state.publish()
    for (const path of before.map((redirect) => redirect.from)) {
      await expect(state.resolve(path)).resolves.toEqual({ action: 'redirect', target: '/tour/new' })
    }
  })

  it.each(['missing history', 'wrong owner', 'duplicate', 'temporary', 'cycle', 'unreadable'])('rejects ambiguous inbound %s', async (problem) => {
    const state = fixture()
    state.history('/tour/before')
    state.data.redirects.push(custom('/tour/before', '/tour/old'))
    if (problem === 'missing history') state.versions.pages.pop()
    if (problem === 'wrong owner') state.versions['tour-products'][1].parent = 99
    if (problem === 'duplicate') state.data.redirects.push(custom('/tour/before', '/tour/new'))
    if (problem === 'temporary') state.data.redirects[0].type = '307'
    if (problem === 'cycle') state.data.redirects.push(custom('/tour/new', '/tour/before'))
    if (problem === 'unreadable') state.payload.find.mockResolvedValue({ docs: [] })
    await expect(prepareWingSideTourRedirect(state.req, input)).rejects.toMatchObject({ code: 'redirect_conflict' })
    expect(state.payload.create).not.toHaveBeenCalled()
  })

  it('rejects chains longer than the public resolver supports', async () => {
    const state = fixture()
    let target = '/tour/old'
    for (const slug of ['first', 'second', 'third', 'fourth']) {
      const path = `/tour/${slug}`
      state.history(path)
      state.data.redirects.push(custom(path, target))
      target = path
    }
    await expect(prepareWingSideTourRedirect(state.req, input)).rejects.toMatchObject({ code: 'redirect_conflict' })
  })

  it('propagates database failures without creating a redirect', async () => {
    const state = fixture()
    state.payload.countVersions.mockRejectedValueOnce(new Error('database unavailable'))
    await expect(prepareWingSideTourRedirect(state.req, input)).rejects.toThrow('database unavailable')
    expect(state.payload.create).not.toHaveBeenCalled()
  })
})

describe('US110 public redirect compatibility', () => {
  it('keeps references on the same Page through repeated renames and content-only publications', async () => {
    const state = fixture()
    await prepareWingSideTourRedirect(state.req, input)
    state.publish()
    await prepareWingSideTourRedirect(state.req, { ...input, from: '/tour/new', to: '/tour/final' })
    state.publish('/tour/final')
    expect(state.data.redirects.map((redirect) => redirect.id)).toEqual([1, 2])
    expect(state.data['payload-kv']).toEqual([
      { id: 1, key: 'wing-side:tour-redirect:1', data: { from: '/tour/old', siteID: 3, pageID: 90, tourID: 48 } },
      { id: 2, key: 'wing-side:tour-redirect:2', data: { from: '/tour/new', siteID: 3, pageID: 90, tourID: 48 } },
    ])
    // Simulate retention pruning both old published paths, not the current publication.
    state.versions.pages = state.versions.pages.filter((entry) => entry.version.pathname === '/tour/final')
    state.versions['tour-products'] = state.versions['tour-products'].filter((entry) => entry.version.slug === 'final')
    const before = structuredClone(state.data.redirects)
    state.payload.create.mockClear()
    await expect(prepareWingSideTourRedirect(state.req, { ...input, from: null, to: '/tour/final' })).resolves.toBe(false)
    state.publish('/tour/final')
    expect(state.payload.create).not.toHaveBeenCalled()
    expect(state.data.redirects).toEqual(before)
    for (const path of ['/tour/old', '/tour/new']) {
      await expect(state.resolve(path)).resolves.toEqual({ action: 'redirect', target: '/tour/final' })
    }
    await expect(state.resolve('/tour/final')).resolves.toEqual({ action: 'none' })
  })

  it.each(['from', 'siteID', 'pageID', 'tourID'])('rejects conflicting durable %s ownership even with retained history', async (field) => {
    const state = fixture()
    await prepareWingSideTourRedirect(state.req, input)
    state.publish()
    expect(state.data.redirects[0].id).toBe(1)
    state.data['payload-kv'][0].data[field] = field === 'from' ? '/tour/other' : 999
    state.payload.create.mockClear()
    await expect(prepareWingSideTourRedirect(state.req, { ...input, from: null })).rejects.toMatchObject({ code: 'redirect_conflict' })
    expect(state.payload.create).not.toHaveBeenCalled()
    await expect(state.resolve()).resolves.toEqual({ action: 'notFound' })
  })

  it.each(['pages', 'tour-products'])('does not let durable proof mask conflicting %s history', async (collection) => {
    const state = fixture()
    await prepareWingSideTourRedirect(state.req, input)
    state.publish()
    state.versions[collection][0].parent = 999
    await expect(prepareWingSideTourRedirect(state.req, { ...input, from: null })).rejects.toMatchObject({ code: 'redirect_conflict' })
    await expect(state.resolve()).resolves.toEqual({ action: 'notFound' })
  })

  it.each(['pages', 'tour-products'])('fails closed for an unproven numeric legacy redirect after %s pruning', async (collection) => {
    const state = fixture()
    state.publish()
    state.data.redirects.push({ ...reference('/tour/old'), id: 1 })
    state.versions[collection] = []
    await expect(prepareWingSideTourRedirect(state.req, { ...input, from: null })).rejects.toMatchObject({ code: 'redirect_conflict' })
    expect(state.payload.create).not.toHaveBeenCalled()
    await expect(state.resolve()).resolves.toEqual({ action: 'notFound' })
  })

  it.each(['custom', 'reference'])('continues to resolve valid %s redirects', async (kind) => {
    const state = fixture()
    state.publish()
    state.data.redirects.push(kind === 'custom' ? custom('/tour/old', '/tour/new') : reference('/tour/old'))
    await expect(state.resolve()).resolves.toEqual({ action: 'redirect', target: '/tour/new' })
  })

  it.each([
    'missing history', 'duplicate redirect', 'foreign history', 'multiple wrappers', 'missing Page',
    'draft Page', 'draft Tour', 'wrong wrapper', 'foreign target', 'foreign target history',
    'live source masked by draft', 'self redirect', 'target redirect',
  ])('fails closed for %s', async (problem) => {
    const state = fixture()
    state.publish()
    state.data.redirects.push(reference('/tour/old'))
    if (problem === 'missing history') state.versions.pages = []
    if (problem === 'duplicate redirect') state.data.redirects.push(reference('/tour/old'))
    if (problem === 'foreign history') state.versions['tour-products'][0].version.site = 4
    if (problem === 'multiple wrappers') state.versions['tour-products'].push({
      parent: 48, version: { site: 3, slug: 'old', wrapperPage: 91, _status: 'published' },
    })
    if (problem === 'missing Page') state.data.pages = []
    if (problem === 'draft Page') state.data.pages[0]._status = 'draft'
    if (problem === 'draft Tour') state.data['tour-products'][0]._status = 'draft'
    if (problem === 'wrong wrapper') state.data['tour-products'][0].wrapperPage = 91
    if (problem === 'foreign target') state.data.pages.push({ id: 99, site: 4, pathname: '/tour/new' })
    if (problem === 'foreign target history') state.versions.pages.push({ parent: 99, version: { site: 4, pathname: '/tour/new' } })
    if (problem === 'live source masked by draft') {
      state.drafts.pages = [...state.data.pages]
      state.data.pages.push({ id: 99, site: 4, pathname: '/tour/old', _status: 'published' })
    }
    if (problem === 'self redirect') state.data.pages[0].pathname = '/tour/old'
    if (problem === 'target redirect') state.data.redirects.push(custom('/tour/new', '/tour/old'))
    await expect(state.resolve()).resolves.toEqual({ action: 'notFound' })
  })
})
