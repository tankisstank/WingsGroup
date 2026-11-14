import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  find: vi.fn(),
  loadCollection: vi.fn(),
  req: { user: { id: 7 } },
  requestHeaders: new Headers({ 'x-test-request': 'site-review' }),
}))

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('next/headers', () => ({ headers: async () => mocks.requestHeaders }))
vi.mock('payload', () => ({
  getPayload: async () => ({ auth: mocks.auth, find: mocks.find }),
  createLocalReq: vi.fn(async () => mocks.req),
}))
vi.mock('@/app/(payload)/api/site-review/loadCollection', () => ({
  loadCollection: mocks.loadCollection,
}))

import { GET } from '@/app/(payload)/api/site-review/route'
import { createLocalReq } from 'payload'

const site = {
  id: 1,
  code: 'wings-go',
  name: 'WingsGo',
  defaultLocale: 'vi',
  supportedLocales: ['vi', 'en'],
}
const pages = [
  { id: 101, site: 1, pathname: '/tour', title: 'Catalog' },
  { id: 102, site: { id: 1 }, pathname: '/', title: 'Original home' },
  { id: 103, site: 1, pathname: '/gioi-thieu', title: 'Introduction' },
  { id: 104, site: 1, pathname: '/tour/japan', title: 'Japan' },
  { id: 201, site: 2, pathname: '/', title: 'Group home' },
  { id: 999, site: 999, pathname: '/', title: 'Outside readable sites' },
]

beforeEach(() => {
  vi.clearAllMocks()
  mocks.auth.mockResolvedValue({ user: mocks.req.user })
  mocks.find.mockResolvedValue({
    docs: [site, { ...site, id: 2, code: 'wings-group', name: 'Group' }],
  })
  mocks.loadCollection.mockImplementation(async ({ collection }) => ({
    docs: collection === 'pages'
      ? pages
      : [{ id: 301, site: 1, slug: 'tour', title: 'Post' }],
  }))
})

describe('US-096 actual Site Review GET document identity', () => {
  it.each([
    [101, '/', '/', '/wingsgo', 'pages'],
    [102, '/ve-wingsgo', '/ve-wingsgo', '/wingsgo/ve-wingsgo', 'pages'],
    [103, '/gioi-thieu', '/gioi-thieu', '/wingsgo/gioi-thieu', 'pages'],
    [104, '/tour/japan', '/tour/japan', '/wingsgo/tour/japan', 'pages'],
    [201, '/', '/', '/', 'pages'],
    [301, '/posts/tour', '/posts/tour', '/wingsgo/posts/tour', 'posts'],
  ])('keeps document %s attached to its projected identity', async (
    id, canonicalPath, publicPath, path, collection,
  ) => {
    const response = await GET()
    expect(response.status).toBe(200)
    expect(response.headers.get('Cache-Control')).toBe('private, no-store')
    const body = await response.json()
    const items = body.sites.flatMap((entry: { children: unknown[] }) => entry.children)
    const item = items.find((entry: { id: number }) => entry.id === id)
    expect(item).toMatchObject({
      id,
      canonicalPath,
      publicPath,
      path,
      locale: 'vi',
      siteCode: id === 201 ? 'wings-group' : 'wings-go',
      editPath: `/admin/collections/${collection}/${id}`,
    })
    const preview = new URL(item.previewPath, 'https://review.example')
    expect(preview.pathname).toBe('/next/preview')
    expect(Object.fromEntries(preview.searchParams)).toEqual({
      collection,
      id: String(id),
      locale: 'vi',
      path: canonicalPath,
    })
    expect(items.some((entry: { id: number }) => entry.id === 999)).toBe(false)
    expect(mocks.auth).toHaveBeenCalledWith({ headers: mocks.requestHeaders })
    expect(createLocalReq).toHaveBeenCalledWith({ user: mocks.req.user }, expect.any(Object))
    expect(mocks.find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'sites',
      overrideAccess: false,
      req: mocks.req,
    }))
    for (const source of ['pages', 'posts']) {
      expect(mocks.loadCollection).toHaveBeenCalledWith(expect.objectContaining({
        collection: source,
        req: mocks.req,
      }))
    }
  })

  it('projects before adding a supported fallback locale prefix', async () => {
    mocks.find.mockResolvedValue({ docs: [{ ...site, defaultLocale: 'vi', supportedLocales: ['en'] }] })
    const response = await GET()
    const body = await response.json()
    const items = body.sites[0].children
    for (const [id, canonicalPath, publicPath] of [
      [101, '/', '/en'],
      [102, '/ve-wingsgo', '/en/ve-wingsgo'],
    ] as const) {
      const item = items.find((entry: { id: number }) => entry.id === id)
      expect(item).toMatchObject({ id, canonicalPath, publicPath, path: `/wingsgo${publicPath}`, locale: 'en' })
      const preview = new URL(item.previewPath, 'https://review.example')
      expect(preview.searchParams.get('id')).toBe(String(id))
      expect(preview.searchParams.get('locale')).toBe('en')
      expect(preview.searchParams.get('path')).toBe(canonicalPath)
    }
  })

  it('rejects anonymous review without reading any collection', async () => {
    mocks.auth.mockResolvedValue({ user: null })
    const response = await GET()
    expect(response.status).toBe(401)
    expect(mocks.find).not.toHaveBeenCalled()
    expect(mocks.loadCollection).not.toHaveBeenCalled()
    expect(createLocalReq).not.toHaveBeenCalled()
  })

  it('fails closed when readable site scope cannot be loaded', async () => {
    mocks.find.mockRejectedValue(new Error('Access denied'))
    const response = await GET()
    expect(response.status).toBe(500)
    expect(await response.json()).not.toHaveProperty('sites')
  })

  it('does not expose documents for sites without a public supported locale', async () => {
    mocks.find.mockResolvedValue({ docs: [{ ...site, supportedLocales: [] }] })
    const response = await GET()
    expect(response.status).toBe(200)
    expect((await response.json()).sites[0].children).toEqual([])
  })
})
