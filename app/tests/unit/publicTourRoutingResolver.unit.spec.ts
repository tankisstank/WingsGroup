import { webcrypto } from 'node:crypto'
import type { Payload } from 'payload'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resolvePublicTourRoute } from '@/tours/publicTourRoute'
import { publicTourLegacyRoutes } from '@/tours/publicTourLegacyRoutes'
import { mintPreviewHandoff, PREVIEW_HANDOFF_COOKIE } from '@/utilities/previewHandoff'

type Doc = Record<string, any>
const at = (document: Doc, path: string): any => path.split('.').reduce((value, key) => value?.[key], document)
const matches = (document: Doc, where: Doc): boolean => Object.entries(where).every(([key, predicate]) => {
  if (key === 'and') return predicate.every((item: Doc) => matches(document, item))
  if (predicate.in) return predicate.in.map(String).includes(String(at(document, key)))
  return String(at(document, key)) === String(predicate.equals)
})

const fixture = () => {
  const sites = [
    { id: 2, code: 'wings-go', isActive: true, primaryDomain: 'wingsgo.vn', defaultLocale: 'vi', supportedLocales: ['vi', 'en'] },
    { id: 3, code: 'wing-side', isActive: true, primaryDomain: 'wingside.vn', defaultLocale: 'en', supportedLocales: ['en', 'it'] },
  ]
  const data: Record<string, Doc[]> = {
    sites,
    pages: [
      { id: 82, site: 2, pathname: '/tour/old', _status: 'published' },
      { id: 85, site: 2, pathname: '/tour/new', _status: 'published' },
      { id: 90, site: 3, pathname: '/tour/draft-linked', _status: 'published' },
      { id: 91, site: 3, pathname: '/tour/marketing', _status: 'published' },
    ],
    'tour-products': [
      { id: 46, site: 2, slug: 'new', wrapperPage: 85, _status: 'published', title: 'Published title' },
      { id: 48, site: 3, slug: 'draft-linked', wrapperPage: 90, _status: 'draft', title: 'Private title' },
    ],
    redirects: [{ id: 5, from: '/tour/old', type: '301', to: { type: 'custom', url: '/tour/new' } }],
  }
  const versions: Record<string, Doc[]> = {
    pages: [{ parent: 82, version: { id: 82, site: 2, pathname: '/tour/old', _status: 'published' } }],
    'tour-products': [{ parent: 46, version: { id: 46, site: 2, slug: 'old', wrapperPage: 82, _status: 'published' } }],
  }
  const drafts: Record<string, Doc[]> = {}
  const payload = {
    collections: { pages: { config: { flattenedFields: [{ type: 'group', name: 'hero' }, { type: 'group', name: 'wingsSideHiFi' }] } } },
    find: vi.fn(async (options: Doc) => {
      expect(options.depth).toBe(0)
      expect(options.overrideAccess).toBe(true)
      expect(options.req.transactionID).toBe('snapshot')
      const documents = options.draft ? drafts[options.collection] || data[options.collection] : data[options.collection]
      return { docs: documents.filter((document) => matches(document, options.where)).slice(0, options.limit) }
    }),
    findVersions: vi.fn(async (options: Doc) => {
      expect(options.depth).toBe(0)
      expect(options.req.transactionID).toBe('snapshot')
      return { docs: versions[options.collection].filter((document) => matches(document, options.where)).slice(0, options.limit) }
    }),
    db: {
      name: 'postgres',
      sessions: { snapshot: { db: {} } },
      execute: vi.fn(async () => undefined),
      findOne: vi.fn(async (options: Doc): Promise<Doc | null> => {
        const page = data.pages.find((document) => matches(document, options.where))
        return page ? { title: { vi: page.title }, hero: { vi: page.hero }, layout: { vi: page.layout } } : null
      }),
      beginTransaction: vi.fn(async () => 'snapshot'),
      commitTransaction: vi.fn(async () => undefined),
      rollbackTransaction: vi.fn(async () => undefined),
    },
  }
  return { data, drafts, versions, payload, resolve: (headers: Headers) => resolvePublicTourRoute(payload as unknown as Payload, headers) }
}

const headers = (host = 'wingsgo.vn', path = '/tour/old') => new Headers({
  'x-site-host': host,
  'x-public-path': path,
})

beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto)
  vi.stubEnv('PREVIEW_HANDOFF_SECRET', 'routing-resolver-test')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('publicTourRouting published identity and provenance', () => {
  const legacyFixture = (route = publicTourLegacyRoutes[2]) => {
    const state = fixture()
    state.versions.pages = []
    state.versions['tour-products'] = []
    const draftProduct = [110, 111, 113, 131].includes(route.productID)
    state.data.pages = [{ id: route.targetWrapperID || 999, site: 2, pathname: route.target, _status: draftProduct ? 'draft' : 'published' }]
    state.data['tour-products'] = [{ id: route.productID, site: 2, slug: route.target.slice('/tour/'.length), wrapperPage: route.targetWrapperID || 999, _status: draftProduct ? 'draft' : 'published', title: 'Published title' }]
    state.data.redirects = [{ id: 50, from: route.from, type: '301', to: { type: 'custom', url: route.target } }]
    return state
  }

  it.each(publicTourLegacyRoutes)('resolves audited SQL product $productID from its exact incoming path', async (route) => {
    const state = legacyFixture(route)
    await expect(state.resolve(headers('wingsgo.vn', route.from))).resolves.toEqual(
      [110, 111, 113, 131].includes(route.productID)
        ? { action: 'notFound' }
        : { action: 'redirect', target: route.target },
    )
    if (![110, 111, 113, 131].includes(route.productID)) {
      await expect(state.resolve(headers('wingsgo.vn', route.target))).resolves.toEqual({ action: 'none' })
    }
  })

  it.each(['published page hidden by draft', 'published product hidden by draft', 'duplicate target', 'foreign history', 'foreign source', 'wrong target', 'revoked redirect'])('denies legacy %s', async (problem) => {
    const route = publicTourLegacyRoutes[2]
    const state = legacyFixture(route)
    if (problem === 'published page hidden by draft') {
      state.data.pages.push({ id: 777, site: 2, pathname: route.from, _status: 'published' })
      state.drafts.pages = [{ ...state.data.pages[0] }, { id: 777, site: 2, pathname: '/elsewhere', _status: 'draft' }]
    }
    if (problem === 'published product hidden by draft') {
      state.data['tour-products'].push({ id: 777, site: 2, slug: route.from.slice('/tour/'.length), _status: 'published' })
      state.drafts['tour-products'] = [{ ...state.data['tour-products'][0] }, { id: 777, site: 2, slug: 'elsewhere', _status: 'draft' }]
    }
    if (problem === 'duplicate target') state.data.pages.push({ ...state.data.pages[0], id: 777 })
    if (problem === 'foreign history') state.versions.pages.push({ parent: 777, version: { site: 3, pathname: route.from, _status: 'published' } })
    if (problem === 'foreign source') state.data.pages.push({ id: 777, site: 3, pathname: route.from, _status: 'published' })
    if (problem === 'wrong target') state.data.redirects[0].to.url = '/tour/other'
    if (problem === 'revoked redirect') state.data.redirects = []
    expect(await state.resolve(headers('wingsgo.vn', route.from))).not.toHaveProperty('target')
  })

  it('redirects approved EN pages only to a published VI Page on the same tenant', async () => {
    const state = fixture()
    state.data.pages.push({ id: 100, site: 2, pathname: '/gioi-thieu', _status: 'published', title: 'Vietnamese' })
    await expect(state.resolve(headers('wingsgo.vn', '/en/about'))).resolves.toEqual({ action: 'temporaryRedirect', target: '/gioi-thieu', locale: 'vi' })
    state.data.pages[state.data.pages.length - 1].site = 3
    await expect(state.resolve(headers('wingsgo.vn', '/en/about'))).resolves.toEqual({ action: 'notFound' })
    await expect(state.resolve(headers('wingsgo.vn', '/en/unknown'))).resolves.toEqual({ action: 'none' })
  })

  it('keeps an English-only site from redirecting to an older Vietnamese page', async () => {
    const state = fixture()
    Object.assign(state.data.sites[0], { defaultLocale: 'en', supportedLocales: ['en'] })
    state.data.pages.push({ id: 100, site: 2, pathname: '/gioi-thieu', _status: 'published', title: 'Vietnamese' })
    await expect(state.resolve(headers('wingsgo.vn', '/en/about'))).resolves.toEqual({ action: 'notFound' })
    expect(state.payload.find.mock.calls.some(([query]) => query.locale === 'vi')).toBe(false)
  })

  it.each(['draft', 'published'] as const)('renders a signed English %s campaign preview', async (mode) => {
    const state = fixture()
    const slug = 'summer-2026-japan'
    const path = `/campaign/${slug}`
    const campaign = { id: 102, site: 2, slug, _status: mode }
    state.data['tour-campaigns'] = mode === 'published' ? [campaign] : []
    state.drafts['tour-campaigns'] = [campaign]
    const request = headers('wingsgo.vn', `/en${path}`)
    await expect(state.resolve(request)).resolves.toEqual({ action: 'notFound' })

    const token = await mintPreviewHandoff({ collection: 'tour-campaigns', documentID: '102',
      locale: 'en', defaultLocale: 'vi', path, siteCode: 'wings-go', mode })
    request.set('cookie', `${PREVIEW_HANDOFF_COOKIE}=${token}`)
    await expect(state.resolve(request)).resolves.toEqual({ action: 'none' })
    expect(state.payload.find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'tour-campaigns', locale: 'en', fallbackLocale: false, draft: mode === 'draft',
    }))
  })

  it('validates Posts listing/detail and preserves an exact authorized EN preview', async () => {
    const state = fixture()
    state.data.posts = [{ id: 101, site: 2, slug: 'cach-doc-lich-khoi-hanh-va-gia', _status: 'published', title: 'Review' }]
    for (const path of ['/posts', '/posts/cach-doc-lich-khoi-hanh-va-gia']) {
      await expect(state.resolve(headers('wingsgo.vn', `/en${path}`))).resolves.toEqual({ action: 'temporaryRedirect', target: path, locale: 'vi' })
    }
    const previewHeaders = headers('wingsgo.vn', '/en/posts/cach-doc-lich-khoi-hanh-va-gia')
    const token = await mintPreviewHandoff({ collection: 'posts', documentID: '101', locale: 'en', defaultLocale: 'vi', path: '/posts/cach-doc-lich-khoi-hanh-va-gia', siteCode: 'wings-go' })
    previewHeaders.set('cookie', `${PREVIEW_HANDOFF_COOKIE}=${token}`)
    await expect(state.resolve(previewHeaders)).resolves.toEqual({ action: 'none' })
  })
  it.each(['custom', 'reference'])('preserves safe generic %s redirects without a render lookup', async (type) => {
    const state = fixture()
    state.data.pages.push({ id: 92, site: 3, pathname: '/contact', _status: 'published' })
    state.data.redirects.push({ id: 8, from: '/tour/marketing', type: '307', to: type === 'custom'
      ? { type, url: '/contact' }
      : { type, reference: { relationTo: 'pages', value: 92 } } })
    await expect(state.resolve(headers('wingside.vn', '/tour/marketing'))).resolves.toEqual({ action: 'temporaryRedirect', target: '/contact' })
  })
  it('flattens repeated same-product renames and invalidates both after revocation', async () => {
    const state = fixture()
    state.data.pages.push({ id: 86, site: 2, pathname: '/tour/final', _status: 'published' })
    state.versions.pages.push({ parent: 85, version: { site: 2, pathname: '/tour/new', _status: 'published' } })
    state.versions['tour-products'].push({ parent: 46, version: { site: 2, slug: 'new', wrapperPage: 85, _status: 'published' } })
    state.data.redirects.push({ id: 6, from: '/tour/new', type: '301', to: { type: 'custom', url: '/tour/final' } })
    state.data['tour-products'][0].slug = 'final'
    state.data['tour-products'][0].wrapperPage = 86
    for (const path of ['/tour/old', '/tour/new']) {
      await expect(state.resolve(headers('wingsgo.vn', path))).resolves.toEqual({ action: 'redirect', target: '/tour/final' })
    }
    state.data['tour-products'][0]._status = 'draft'
    for (const path of ['/tour/old', '/tour/new']) {
      expect(await state.resolve(headers('wingsgo.vn', path))).not.toHaveProperty('target')
    }
  })
  it('omits nested group and tab arrays in both current and version identity reads', async () => {
    const state = fixture()
    const nestedGroup = {
      type: 'group',
      name: 'nestedWrapper',
      flattenedFields: [{
        type: 'tab',
        name: 'panel',
        flattenedFields: [{
          type: 'group',
          name: 'body',
          flattenedFields: [
            { type: 'array', name: 'cards' },
            { type: 'group', name: 'emptyGroup', flattenedFields: [] },
          ],
        }],
      }],
    }
    state.payload.collections.pages.config.flattenedFields.push(nestedGroup)
    await expect(state.resolve(headers())).resolves.toEqual({ action: 'redirect', target: '/tour/new' })
    const expected = { nestedWrapper: { panel: { body: { emptyGroup: {} } } } }
    const pageReads = state.payload.find.mock.calls.map(([query]) => query).filter((query) => query.collection === 'pages')
    const versionReads = state.payload.findVersions.mock.calls.map(([query]) => query).filter((query) => query.collection === 'pages')
    expect(pageReads.length).toBeGreaterThan(0)
    expect(versionReads.length).toBeGreaterThan(0)
    for (const query of pageReads) {
      expect(query.select).toMatchObject({ id: true, site: true, ...expected })
    }
    for (const query of versionReads) {
      expect(query.select.version).toMatchObject(expected)
    }
  })

  it('proves actual rename shape: same product with different original/current wrappers', async () => {
    const state = fixture()
    await expect(state.resolve(headers())).resolves.toEqual({ action: 'redirect', target: '/tour/new' })
    expect(state.payload.db.beginTransaction).toHaveBeenCalledWith({ isolationLevel: 'repeatable read', accessMode: 'read only' })
    expect(state.payload.db.commitTransaction).toHaveBeenCalledWith('snapshot')
    const pageRead = state.payload.find.mock.calls.map(([query]) => query).find((query) => query.collection === 'pages')
    expect(pageRead?.select).toMatchObject({ hero: {}, wingsSideHiFi: {} })
  })

  it('accepts an audited SQL legacy route only with the live product and wrapper identity', async () => {
    const state = fixture()
    state.data.pages = [{ id: 316, site: 2, pathname: '/tour/ha-noi-seoul-nami-everland-hai-tao-vj', _status: 'published' }]
    state.data['tour-products'] = [{ id: 112, site: 2, slug: 'ha-noi-seoul-nami-everland-hai-tao-vj', wrapperPage: 316, _status: 'published', title: 'Published title' }]
    state.data.redirects = [{ id: 5, from: '/tour/hn-seoul-nami-everland-haitao', type: '301', to: { type: 'custom', url: '/tour/ha-noi-seoul-nami-everland-hai-tao-vj' } }]
    await expect(state.resolve(headers('wingsgo.vn', '/tour/hn-seoul-nami-everland-haitao'))).resolves.toEqual({
      action: 'redirect', target: '/tour/ha-noi-seoul-nami-everland-hai-tao-vj',
    })
  })

  it('permits the two audited moved wrappers when the old wrapper identity is exact', async () => {
    const state = fixture()
    state.data.pages = [
      { id: 327, site: 2, pathname: '/tour/h-ni-busan-gyeongju-seoul-o-nami-tu-in-ven-bin-haeundae-c-hng-muhly-lng-vn-ha-huinnyeoul', _status: 'published' },
      { id: 365, site: 2, pathname: '/tour/ha-noi-busan-gyeongju-seoul-dao-nami-tau-dien-ven-bien-haeundae-co-hong-muhly-lang-van-hoa-huinnyeoul-vna', _status: 'published' },
    ]
    state.data['tour-products'] = [{ id: 124, site: 2, slug: 'ha-noi-busan-gyeongju-seoul-dao-nami-tau-dien-ven-bien-haeundae-co-hong-muhly-lang-van-hoa-huinnyeoul-vna', wrapperPage: 365, _status: 'published', title: 'Published title' }]
    state.data.redirects = [{ id: 18, from: '/tour/h-ni-busan-gyeongju-seoul-o-nami-tu-in-ven-bin-haeundae-c-hng-muhly-lng-vn-ha-huinnyeoul', type: '301', to: { type: 'custom', url: '/tour/ha-noi-busan-gyeongju-seoul-dao-nami-tau-dien-ven-bien-haeundae-co-hong-muhly-lang-van-hoa-huinnyeoul-vna' } }]
    await expect(state.resolve(headers('wingsgo.vn', '/tour/h-ni-busan-gyeongju-seoul-o-nami-tu-in-ven-bin-haeundae-c-hng-muhly-lng-vn-ha-huinnyeoul'))).resolves.toEqual({
      action: 'redirect', target: '/tour/ha-noi-busan-gyeongju-seoul-dao-nami-tau-dien-ven-bien-haeundae-co-hong-muhly-lang-van-hoa-huinnyeoul-vna',
    })
  })

  it.each(['foreign site', 'wrong product', 'wrong wrapper', 'source conflict', 'draft target', 'target chain'])('rejects an audited legacy route when live identity has %s', async (problem) => {
    const state = fixture()
    state.data.pages = [{ id: 316, site: 2, pathname: '/tour/ha-noi-seoul-nami-everland-hai-tao-vj', _status: 'published' }]
    state.data['tour-products'] = [{ id: 112, site: 2, slug: 'ha-noi-seoul-nami-everland-hai-tao-vj', wrapperPage: 316, _status: 'published', title: 'Published title' }]
    state.data.redirects = [{ id: 5, from: '/tour/hn-seoul-nami-everland-haitao', type: '301', to: { type: 'custom', url: '/tour/ha-noi-seoul-nami-everland-hai-tao-vj' } }]
    if (problem === 'foreign site') state.data['tour-products'][0].site = 3
    if (problem === 'wrong product') state.data['tour-products'][0].id = 113
    if (problem === 'wrong wrapper') state.data['tour-products'][0].wrapperPage = 315
    if (problem === 'source conflict') state.data.pages.push({ id: 317, site: 2, pathname: '/tour/hn-seoul-nami-everland-haitao', _status: 'published' })
    if (problem === 'draft target') state.data['tour-products'][0]._status = 'draft'
    if (problem === 'target chain') state.data.redirects.push({ id: 6, from: '/tour/ha-noi-seoul-nami-everland-hai-tao-vj', type: '301', to: { type: 'custom', url: '/tour/other' } })
    await expect(state.resolve(headers('wingsgo.vn', '/tour/hn-seoul-nami-everland-haitao'))).resolves.toEqual({ action: 'notFound' })
  })

  it('accepts a moved original wrapper using published history rather than requiring its current path', async () => {
    const state = fixture()
    state.data.pages[0].pathname = '/tour/retired'
    await expect(state.resolve(headers())).resolves.toEqual({ action: 'redirect', target: '/tour/new' })
  })

  it('returns notFound for an intentionally draft product but preserves marketing Pages', async () => {
    const state = fixture()
    await expect(state.resolve(headers('wingside.vn', '/tour/draft-linked'))).resolves.toEqual({ action: 'notFound' })
    await expect(state.resolve(headers('wingside.vn', '/tour/marketing'))).resolves.toEqual({ action: 'none' })
  })

  it('uses retained wrapper lineage to deny a missing/unlinked product', async () => {
    const state = fixture()
    state.data['tour-products'] = []
    await expect(state.resolve(headers())).resolves.toEqual({ action: 'notFound' })
  })

  it('keeps the anonymous published snapshot when a newer draft changes slug and wrapper', async () => {
    const state = fixture()
    state.drafts['tour-products'] = [{ id: 46, site: 2, slug: 'next-draft', wrapperPage: 100, _status: 'draft' }]
    state.versions['tour-products'].push({ parent: 46, version: { site: 2, slug: 'new', wrapperPage: 85, _status: 'published' } })
    await expect(state.resolve(headers('wingsgo.vn', '/tour/new'))).resolves.toEqual({ action: 'none' })
    const publicQuery = state.payload.find.mock.calls.map(([query]) => query).find((query) => query.collection === 'tour-products' && !query.draft)
    expect(publicQuery).toBeDefined()
    const publicationQuery = state.payload.find.mock.calls.map(([query]) => query)
      .find((query) => query.collection === 'tour-products' && JSON.stringify(query.where).includes('published'))
    expect(publicationQuery?.fallbackLocale).toBe(false)
  })

  it.each(['foreign history', 'foreign wrapper', 'foreign product', 'relinked original wrapper', 'occupied source', 'missing history', 'draft target', 'wrong target tenant', 'different product', 'wrong wrapper', 'chain', 'unsafe target', 'duplicate candidate'])('rejects %s', async (problem) => {
    const state = fixture()
    switch (problem) {
      case 'foreign history':
        state.versions['tour-products'].push({ parent: 60, version: { site: 3, slug: 'old', wrapperPage: 60, _status: 'published' } })
        break
      case 'foreign wrapper':
        state.data.pages.push({ id: 60, site: 3, pathname: '/tour/old', _status: 'published' })
        break
      case 'foreign product':
        state.data['tour-products'].push({ id: 60, site: 3, slug: 'old', _status: 'draft' })
        break
      case 'relinked original wrapper':
        state.data['tour-products'].push({ id: 60, site: 2, slug: 'another', wrapperPage: 82, _status: 'draft' })
        break
      case 'occupied source':
        state.data.pages.push({ id: 60, site: 2, pathname: '/tour/old', _status: 'published' })
        break
      case 'missing history':
        state.versions['tour-products'] = []
        break
      case 'draft target':
        state.data['tour-products'][0]._status = 'draft'
        break
      case 'wrong target tenant':
        state.data['tour-products'][0].site = 3
        break
      case 'different product':
        state.data['tour-products'][0].id = 60
        break
      case 'wrong wrapper':
        state.data['tour-products'][0].wrapperPage = 60
        break
      case 'chain':
        state.data.redirects.push({ id: 6, from: '/tour/new', type: '301', to: { type: 'custom', url: '/tour/old' } })
        break
      case 'unsafe target':
        state.data.redirects[0].to.url = 'https://evil.test/tour/new'
        break
      case 'duplicate candidate':
        state.data.redirects.push(state.data.redirects[0])
        break
    }
    expect(await state.resolve(headers())).not.toHaveProperty('target')
  })

  it('cannot borrow another tenant’s valid redirect when both paths exist locally', async () => {
    const state = fixture()
    state.data.pages.push(
      { id: 70, site: 3, pathname: '/tour/old', _status: 'published' },
      { id: 71, site: 3, pathname: '/tour/new', _status: 'published' },
    )
    state.data['tour-products'].push({ id: 70, site: 3, slug: 'new', wrapperPage: 71, _status: 'published', title: 'Foreign' })
    expect(await state.resolve(headers('wingside.vn'))).not.toHaveProperty('target')
  })

  it('rejects unknown/ambiguous hosts, disabled locales and production aliases', async () => {
    const state = fixture()
    await expect(state.resolve(headers('unknown.invalid'))).resolves.toEqual({ action: 'notFound' })
    state.data.sites.push({ ...state.data.sites[0], id: 9 })
    await expect(state.resolve(headers())).resolves.toEqual({ action: 'notFound' })
    await expect(state.resolve(headers('wingside.vn', '/vi/tour/draft-linked'))).resolves.toEqual({ action: 'notFound' })
    vi.stubEnv('NODE_ENV', 'production')
    await expect(state.resolve(headers('localhost', '/wing-side/tour/draft-linked'))).resolves.toEqual({ action: 'notFound' })
  })

  it('authenticates the exact preview document/path/site/locale for draft and published modes', async () => {
    const state = fixture()
    for (const mode of ['draft', 'published'] as const) {
      const product = state.data['tour-products'][1]
      product._status = mode === 'draft' ? 'draft' : 'published'
      const requestHeaders = headers('wingside.vn', '/tour/draft-linked')
      const token = await mintPreviewHandoff({ collection: 'tour-products', documentID: '48', locale: 'en', defaultLocale: 'en', mode, path: '/tour/draft-linked', siteCode: 'wing-side' })
      requestHeaders.set('cookie', `${PREVIEW_HANDOFF_COOKIE}=${token}`)
      await expect(state.resolve(requestHeaders)).resolves.toEqual({ action: 'none' })
    }
  })

  it.each(['forged', 'wrong-document', 'wrong-site', 'wrong-path', 'wrong-locale', 'expired'])('does not exempt %s previews', async (problem) => {
    const state = fixture()
    const requestHeaders = headers('wingside.vn', '/tour/draft-linked')
    const token = await mintPreviewHandoff({
      collection: 'tour-products', documentID: problem === 'wrong-document' ? '49' : '48',
      locale: problem === 'wrong-locale' ? 'it' : 'en', defaultLocale: 'en',
      path: problem === 'wrong-path' ? '/tour/another' : '/tour/draft-linked',
      siteCode: problem === 'wrong-site' ? 'wings-go' : 'wing-side',
    })
    requestHeaders.set('cookie', `${PREVIEW_HANDOFF_COOKIE}=${problem === 'forged' ? 'forged' : token}; __prerender_bypass=forged`)
    if (problem === 'expired') vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61000)
    await expect(state.resolve(requestHeaders)).resolves.toEqual({ action: 'notFound' })
    vi.restoreAllMocks()
  })

  it('surfaces DB and bounded-history failures instead of fabricating absence', async () => {
    const state = fixture()
    state.payload.find.mockRejectedValueOnce(new Error('database unavailable'))
    await expect(state.resolve(headers())).rejects.toThrow('database unavailable')
    expect(state.payload.db.rollbackTransaction).toHaveBeenCalledWith('snapshot')
    const bounded = fixture()
    bounded.versions['tour-products'] = Array.from({ length: 101 }, () => bounded.versions['tour-products'][0])
    await expect(bounded.resolve(headers())).rejects.toThrow('lookup bound')
  })

  it('bounds pool acquisition and rolls back a transaction arriving after the deadline', async () => {
    const state = fixture()
    let releaseAcquisition!: (transactionID: string) => void
    state.payload.db.beginTransaction.mockImplementation(() => new Promise<string>((resolve) => {
      releaseAcquisition = resolve
    }))
    await expect(resolvePublicTourRoute(state.payload as unknown as Payload, headers(), Date.now() + 25))
      .rejects.toThrow('acquisition deadline exceeded')
    expect(state.payload.find).not.toHaveBeenCalled()
    releaseAcquisition('late-transaction')
    await vi.waitFor(() => expect(state.payload.db.rollbackTransaction).toHaveBeenCalledWith('late-transaction'))
    expect(state.payload.db.commitTransaction).not.toHaveBeenCalled()
  })

  it('runs localized renderability within the same budgeted snapshot and rolls back read failures', async () => {
    const state = fixture()
    const publicHeaders = headers('wingsgo.vn', '/tour/new')
    await expect(resolvePublicTourRoute(state.payload as unknown as Payload, publicHeaders, Date.now() + 750, true))
      .resolves.toEqual({ action: 'notFound' })
    expect(state.payload.db.findOne).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'pages', locale: 'vi',
      req: expect.objectContaining({ transactionID: 'snapshot' }),
      where: { and: [{ id: { equals: 85 } }, { site: { equals: 2 } },
        { pathname: { equals: '/tour/new' } }, { _status: { equals: 'published' } }] },
    }))
    state.data.pages[1].title = 'Published wrapper'
    await expect(resolvePublicTourRoute(state.payload as unknown as Payload, publicHeaders, Date.now() + 750, true))
      .resolves.toEqual({ action: 'none' })
    state.data.pages[1].title = 'Page'
    state.data.pages[1].layout = [{ blockType: 'content' }]
    await expect(resolvePublicTourRoute(state.payload as unknown as Payload, publicHeaders, Date.now() + 750, true))
      .resolves.toEqual({ action: 'none' })
    state.payload.db.findOne.mockRejectedValueOnce(new Error('Page SQL timeout'))
    await expect(resolvePublicTourRoute(state.payload as unknown as Payload, publicHeaders, Date.now() + 750, true))
      .rejects.toThrow('Page SQL timeout')
    expect(state.payload.db.rollbackTransaction).toHaveBeenCalledWith('snapshot')
    state.payload.db.findOne.mockResolvedValueOnce({ title: { en: 'Other language only' } })
    await expect(resolvePublicTourRoute(state.payload as unknown as Payload, publicHeaders, Date.now() + 750, true))
      .resolves.toEqual({ action: 'notFound' })
  })
})
