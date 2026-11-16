/* eslint-disable @typescript-eslint/no-explicit-any */
import { webcrypto } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const io = vi.hoisted(() => ({
  find: vi.fn(),
  site: {
    id: 2,
    code: 'wings-go',
    primaryDomain: 'wingsgo.vn',
    defaultLocale: 'vi',
    supportedLocales: ['vi', 'en'],
  },
}))

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: async () => ({ find: io.find }) }))
vi.mock('@/utilities/siteContext', () => ({
  getCurrentSite: async () => io.site,
  appendSiteWhere: async (where: unknown) => ({ and: [{ site: { equals: io.site.id } }, where] }),
}))
vi.mock('@/utilities/getSiteSettings', () => ({ getCurrentSiteSettings: async () => ({}) }))
vi.mock('@/utilities/previewHandoff', async (importOriginal) => ({
  ...((await importOriginal()) as Record<string, unknown>),
  isAuthorizedDraftMode: async () => false,
  isAuthorizedPreviewFrameRequest: async () => false,
}))

import { proxy } from '@/proxy'
import { resolvePublicTourRoute } from '@/tours/publicTourRoute'
import { authenticatePublicTourLookup, PUBLIC_TOUR_RESOLVER_PATH } from '@/tours/publicTourRouteTransport'
import { mintPreviewHandoff, PREVIEW_HANDOFF_COOKIE } from '@/utilities/previewHandoff'
import { getWingsGoSourcePath } from '@/utilities/wingsGoPageRoles'

type Document = Record<string, any>
const matches = (document: Document, where: Document): boolean =>
  Object.entries(where || {}).every(([field, predicate]) => {
    if (field === 'and') return predicate.every((condition: Document) => matches(document, condition))
    if (field === 'or') return predicate.some((condition: Document) => matches(document, condition))
    const value = field.split('.').reduce((current, key) => current?.[key], document)
    if (predicate.in) return predicate.in.map(String).includes(String(value))
    return String(value) === String(predicate.equals)
  })

function fixture() {
  const data: Record<string, Document[]> = {
    sites: [
      { ...io.site, isActive: true },
      { id: 3, code: 'wing-side', primaryDomain: 'wingside.vn', defaultLocale: 'en', supportedLocales: ['vi', 'en'], isActive: true },
    ],
    pages: [
      { id: 221, site: 2, pathname: '/', title: 'Original home', _status: 'published', layout: [{ blockType: 'content' }] },
      { id: 208, site: 2, pathname: '/tour', title: 'Catalog', _status: 'published', layout: [{ blockType: 'content' }] },
      { id: 310, site: 3, pathname: '/tour', title: 'Other tenant catalog', _status: 'published', layout: [{ blockType: 'content' }] },
      { id: 222, site: 2, pathname: '/', title: 'Draft home', _status: 'draft', layout: [{ blockType: 'content' }] },
    ],
    'tour-products': [],
    posts: [],
    redirects: [],
  }

  const find = vi.fn(async (options: Document) => {
    if (options.collection !== 'sites') {
      expect(options.fallbackLocale).toBe(false)
      if (options.req?.transactionID) expect(options.depth).toBe(0)
    }
    return {
      docs: structuredClone(
        (data[options.collection] || [])
          .filter((document) => matches(document, options.where))
          .slice(0, options.limit || undefined),
      ),
    }
  })

  const payload = {
    find,
    findVersions: vi.fn(async () => ({ docs: [] })),
    db: {
      name: 'postgres',
      sessions: { snapshot: { db: {} } },
      execute: vi.fn(async () => undefined),
      beginTransaction: vi.fn(async () => 'snapshot'),
      commitTransaction: vi.fn(async () => undefined),
      rollbackTransaction: vi.fn(async () => undefined),
      findOne: vi.fn(async (options: Document) => {
        const document = data.pages.find((page) => matches(page, options.where))
        return document
          ? { title: { en: document.title, vi: document.title }, layout: { en: document.layout, vi: document.layout } }
          : null
      }),
    },
  }

  io.find.mockImplementation(find)
  const decisions: Document[] = []
  const transport = vi.fn(async (url: string, options: RequestInit) => {
    const request = new Request(url, options)
    expect(new URL(url).pathname).toBe(PUBLIC_TOUR_RESOLVER_PATH)
    expect(await authenticatePublicTourLookup(request)).toBe(true)
    const decision = await resolvePublicTourRoute(payload as never, request.headers, Date.now() + 750)
    decisions.push(decision)
    return Response.json(decision)
  })
  vi.stubGlobal('fetch', transport)
  const request = (url: string, method = 'GET', headers: Record<string, string> = {}) =>
    proxy(
      new NextRequest(url, {
        method,
        headers: { host: new URL(url).host, ...headers },
      }),
    )

  return { data, payload, find, decisions, transport, request }
}

beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto)
  vi.stubEnv('NODE_ENV', 'test')
  vi.stubEnv('SITE_CONTEXT_SECRET', 'committed-preview-resolver-site-context')
  vi.stubEnv('PREVIEW_HANDOFF_SECRET', 'committed-preview-resolver-secret')
  vi.stubEnv('PORT', '3199')
  vi.clearAllMocks()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('US-096 committed preview resolver regression (persisted sources 221 and 208)', () => {
  it.each([
    ['GET', '/ve-wingsgo', '221'],
    ['HEAD', '/ve-wingsgo', '221'],
    ['GET', '/', '208'],
    ['HEAD', '/', '208'],
  ])('preserves authorized EN %s preview for public %s backed by source document %s', async (method, publicPath, documentID) => {
    const state = fixture()
    const source = state.data.pages.find((document) => String(document.id) === documentID)!
    expect(getWingsGoSourcePath('wings-go', publicPath)).toBe(source.pathname)

    const token = await mintPreviewHandoff({
      collection: 'pages',
      documentID,
      siteCode: 'wings-go',
      locale: 'en',
      defaultLocale: 'vi',
      path: publicPath,
      mode: 'published',
      hasPublishedVersion: true,
    })
    expect(token).toBeTruthy()

    const pathname = publicPath === '/' ? '/en' : `/en${publicPath}`
    const response = await state.request(`https://wingsgo.vn${pathname}`, method, {
      cookie: `${PREVIEW_HANDOFF_COOKIE}=${token}`,
    })

    expect(state.decisions.at(-1)).toEqual({ action: 'none' })
    expect(response.status).toBe(200)
    expect(response.headers.get('location')).toBeNull()
  })

  it('rejects preview with mismatched signed path (wrongpath negative)', async () => {
    const state = fixture()
    const wrongPathToken = await mintPreviewHandoff({
      collection: 'pages',
      documentID: '221',
      siteCode: 'wings-go',
      locale: 'en',
      defaultLocale: 'vi',
      path: '/wrong-path',
      mode: 'published',
      hasPublishedVersion: true,
    })

    const response = await state.request('https://wingsgo.vn/en/ve-wingsgo', 'GET', {
      cookie: `${PREVIEW_HANDOFF_COOKIE}=${wrongPathToken}`,
    })
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('https://wingsgo.vn/ve-wingsgo')
  })

  it('rejects preview with wrong documentID (wrongID negative)', async () => {
    const state = fixture()
    const wrongIdToken = await mintPreviewHandoff({
      collection: 'pages',
      documentID: '999',
      siteCode: 'wings-go',
      locale: 'en',
      defaultLocale: 'vi',
      path: '/ve-wingsgo',
      mode: 'published',
      hasPublishedVersion: true,
    })

    const response = await state.request('https://wingsgo.vn/en/ve-wingsgo', 'GET', {
      cookie: `${PREVIEW_HANDOFF_COOKIE}=${wrongIdToken}`,
    })
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('https://wingsgo.vn/ve-wingsgo')
  })

  it('rejects preview with foreign tenant token (tenant negative)', async () => {
    const state = fixture()
    const foreignTenantToken = await mintPreviewHandoff({
      collection: 'pages',
      documentID: '310',
      siteCode: 'wing-side',
      locale: 'en',
      defaultLocale: 'en',
      path: '/',
      mode: 'published',
      hasPublishedVersion: true,
    })

    const response = await state.request('https://wingsgo.vn/en', 'GET', {
      cookie: `${PREVIEW_HANDOFF_COOKIE}=${foreignTenantToken}`,
    })
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('https://wingsgo.vn/')
  })

  it('rejects preview when document is draft but token mode is published (draftpublished negative)', async () => {
    const state = fixture()
    const unauthedDraftToken = await mintPreviewHandoff({
      collection: 'pages',
      documentID: '222',
      siteCode: 'wings-go',
      locale: 'en',
      defaultLocale: 'vi',
      path: '/ve-wingsgo',
      mode: 'published',
      hasPublishedVersion: false,
    })

    const response = await state.request('https://wingsgo.vn/en/ve-wingsgo', 'GET', {
      cookie: `${PREVIEW_HANDOFF_COOKIE}=${unauthedDraftToken}`,
    })
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('https://wingsgo.vn/ve-wingsgo')
  })

  it('rejects preview when signed public root / is paired with former home document ID 221', async () => {
    const state = fixture()
    const mismatchedRootToken = await mintPreviewHandoff({
      collection: 'pages',
      documentID: '221',
      siteCode: 'wings-go',
      locale: 'en',
      defaultLocale: 'vi',
      path: '/',
      mode: 'published',
      hasPublishedVersion: true,
    })

    const response = await state.request('https://wingsgo.vn/en', 'GET', {
      cookie: `${PREVIEW_HANDOFF_COOKIE}=${mismatchedRootToken}`,
    })
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('https://wingsgo.vn/')
  })

  it('rejects preview when signed public /ve-wingsgo is paired with catalog document ID 208', async () => {
    const state = fixture()
    const mismatchedIntroToken = await mintPreviewHandoff({
      collection: 'pages',
      documentID: '208',
      siteCode: 'wings-go',
      locale: 'en',
      defaultLocale: 'vi',
      path: '/ve-wingsgo',
      mode: 'published',
      hasPublishedVersion: true,
    })

    const response = await state.request('https://wingsgo.vn/en/ve-wingsgo', 'GET', {
      cookie: `${PREVIEW_HANDOFF_COOKIE}=${mismatchedIntroToken}`,
    })
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('https://wingsgo.vn/ve-wingsgo')
  })
})
