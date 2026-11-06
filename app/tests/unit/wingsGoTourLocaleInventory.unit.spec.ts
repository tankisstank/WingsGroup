import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ resolve: vi.fn(), find: vi.fn() }))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: async () => ({ find: mocks.find }) }))
vi.mock('@/utilities/siteContext', () => ({
  getCurrentSite: async () => ({ code: 'wings-go', id: 2, primaryDomain: 'wingsgo.vn',
    defaultLocale: 'vi', supportedLocales: ['vi', 'en'] }),
}))
vi.mock('@/tours/publicTourRoute', () => ({ resolvePublicTourRoute: mocks.resolve }))

import { queryPublishedPageLocalesByExactPath } from '@/utilities/pageLocaleInventory'

describe('WingsGo tour advertised locales', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.find.mockResolvedValue({ docs: [{ title: 'Published wrapper' }] })
    mocks.resolve.mockImplementation(async (_payload, _headers, _deadline, isRenderable) => ({
      action: await isRenderable({ transactionID: 'bounded-snapshot' }) ? 'none' : 'notFound',
    }))
  })

  it('uses the public boundary and excludes missing English content', async () => {
    mocks.resolve.mockImplementation(async (_payload, headers: Headers, _deadline, isRenderable) => ({
      action: headers.get('x-public-path')?.startsWith('/en/') ? 'notFound'
        : await isRenderable({ transactionID: 'bounded-snapshot' }) ? 'none' : 'notFound',
    }))
    expect(await queryPublishedPageLocalesByExactPath({ requestedPath: '/tour/live/' })).toEqual(['vi'])
    expect(mocks.resolve).toHaveBeenCalledTimes(2)
    expect(mocks.resolve.mock.calls[1]![1].get('x-site-host')).toBe('wingsgo.vn')
    expect(mocks.resolve.mock.calls[1]![1].get('cookie')).toBeNull()
    expect(mocks.find).toHaveBeenCalledTimes(1)
  })

  it('retains English once the exact tour is publicly resolvable', async () => {
    expect(await queryPublishedPageLocalesByExactPath({ requestedPath: '/tour/translated' })).toEqual(['vi', 'en'])
  })

  it('excludes an empty localized wrapper even when the tour boundary allows it', async () => {
    mocks.find.mockImplementation(async ({ locale }) => ({
      docs: [{ title: locale === 'vi' ? 'Published wrapper' : 'Page', hero: null, layout: [] }],
    }))
    expect(await queryPublishedPageLocalesByExactPath({ requestedPath: '/tour/translated' })).toEqual(['vi'])
    for (const [query] of mocks.find.mock.calls) {
      expect(query).toMatchObject({ collection: 'pages', draft: false, fallbackLocale: false,
        req: { transactionID: 'bounded-snapshot' },
        overrideAccess: false, where: { and: [{ site: { equals: 2 } },
          { pathname: { equals: '/tour/translated' } }, { _status: { equals: 'published' } }] } })
    }
  })

  it('suppresses locales when their transaction-bound Page read fails', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mocks.find.mockRejectedValue(new Error('statement timeout'))
    expect(await queryPublishedPageLocalesByExactPath({ requestedPath: '/tour/blocked' })).toEqual([])
    expect(warning).toHaveBeenCalledTimes(2)
    warning.mockRestore()
  })

  it('excludes aliases and fails closed when the publication lookup fails', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mocks.resolve.mockResolvedValueOnce({ action: 'redirect', target: '/tour/canonical' })
      .mockRejectedValueOnce(new Error('database unavailable'))
    expect(await queryPublishedPageLocalesByExactPath({ requestedPath: '/tour/old' })).toEqual([])
    expect(warning).toHaveBeenCalledTimes(1)
    warning.mockRestore()
  })
})
