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
  })

  it('uses the public boundary and excludes missing English content', async () => {
    mocks.resolve.mockImplementation(async (_payload, headers: Headers) => ({
      action: headers.get('x-public-path')?.startsWith('/en/') ? 'notFound' : 'none',
    }))
    expect(await queryPublishedPageLocalesByExactPath({ requestedPath: '/tour/live/' })).toEqual(['vi'])
    expect(mocks.resolve).toHaveBeenCalledTimes(2)
    expect(mocks.resolve.mock.calls[1]![1].get('x-site-host')).toBe('wingsgo.vn')
    expect(mocks.resolve.mock.calls[1]![1].get('cookie')).toBeNull()
    expect(mocks.find).not.toHaveBeenCalled()
  })

  it('retains English once the exact tour is publicly resolvable', async () => {
    mocks.resolve.mockResolvedValue({ action: 'none' })
    expect(await queryPublishedPageLocalesByExactPath({ requestedPath: '/tour/translated' })).toEqual(['vi', 'en'])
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
