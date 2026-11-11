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
    mocks.resolve.mockResolvedValue({ action: 'none' })
  })

  it('uses the public boundary and excludes missing English content', async () => {
    mocks.resolve.mockImplementation(async (_payload, headers: Headers) => ({
      action: headers.get('x-public-path')?.startsWith('/en/') ? 'notFound' : 'none',
    }))
    expect(await queryPublishedPageLocalesByExactPath({ requestedPath: '/tour/live/' })).toEqual(['vi'])
    expect(mocks.resolve).toHaveBeenCalledTimes(2)
    expect(mocks.resolve.mock.calls[1]![1].get('x-site-host')).toBe('wingsgo.vn')
    expect(mocks.resolve.mock.calls[1]![1].get('cookie')).toBeNull()
    expect(mocks.resolve.mock.calls[0]![3]).toBe(true)
    expect(mocks.find).not.toHaveBeenCalled()
  })

  it('retains English once the exact tour is publicly resolvable', async () => {
    expect(await queryPublishedPageLocalesByExactPath({ requestedPath: '/tour/translated' })).toEqual(['vi', 'en'])
  })

  it('checks both locales before either lookup settles and preserves locale order', async () => {
    let completeVietnamese!: (decision: { action: 'none' }) => void
    let completeEnglish!: (decision: { action: 'none' }) => void
    const vietnamese = new Promise<{ action: 'none' }>((resolve) => { completeVietnamese = resolve })
    const english = new Promise<{ action: 'none' }>((resolve) => { completeEnglish = resolve })
    mocks.resolve.mockImplementation((_payload, headers: Headers) =>
      headers.get('x-public-path')?.startsWith('/en/') ? english : vietnamese,
    )

    const inventory = queryPublishedPageLocalesByExactPath({ requestedPath: '/tour/concurrent' })
    try {
      await vi.waitFor(() => expect(mocks.resolve).toHaveBeenCalledTimes(2), { timeout: 100 })
      completeEnglish({ action: 'none' })
      await Promise.resolve()
      completeVietnamese({ action: 'none' })
      expect(await inventory).toEqual(['vi', 'en'])
    } finally {
      completeVietnamese({ action: 'none' })
      completeEnglish({ action: 'none' })
      await inventory
    }
  })

  it('excludes an empty localized wrapper even when the tour boundary allows it', async () => {
    mocks.resolve.mockImplementation(async (_payload, headers: Headers, _deadline, checkPage) => ({
      action: checkPage && headers.get('x-public-path')?.startsWith('/en/') ? 'notFound' : 'none',
    }))
    expect(await queryPublishedPageLocalesByExactPath({ requestedPath: '/tour/translated' })).toEqual(['vi'])
    expect(mocks.find).not.toHaveBeenCalled()
  })

  it.each(['vi', 'en'])('keeps the other locale when only %s lookup fails', async (failedLocale) => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mocks.resolve.mockImplementation(async (_payload, headers: Headers) => {
      const locale = headers.get('x-public-path')?.startsWith('/en/') ? 'en' : 'vi'
      if (locale === failedLocale) throw new Error('statement timeout')
      return { action: 'none' }
    })
    try {
      expect(await queryPublishedPageLocalesByExactPath({ requestedPath: '/tour/partial' }))
        .toEqual(failedLocale === 'vi' ? ['en'] : ['vi'])
      expect(warning).toHaveBeenCalledTimes(1)
    } finally {
      warning.mockRestore()
    }
  })

  it('suppresses locales when their transaction-bound Page read fails', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mocks.resolve.mockRejectedValue(new Error('statement timeout'))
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
