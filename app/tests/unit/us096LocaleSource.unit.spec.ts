import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ getCurrentSite: vi.fn() }))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: vi.fn() }))
vi.mock('@/utilities/siteContext', () => ({ getCurrentSite: mocks.getCurrentSite }))

import { queryPublishedPageLocalesByExactPath } from '@/utilities/pageLocaleInventory'

describe('US096 published locale source projection on production baseline', () => {
  beforeEach(() => {
    mocks.getCurrentSite.mockResolvedValue({
      id: 2, code: 'wings-go', defaultLocale: 'vi', supportedLocales: ['vi', 'en'],
    })
  })

  it.each([['/', '/tour'], ['/ve-wingsgo', '/']])(
    'reads public %s from CMS %s asserting retained F0 VI-only policy', async (requestedPath, sourcePath) => {
      const payload = { find: vi.fn(async () => ({ docs: [{ title: 'Published source' }] })) }
      await expect(queryPublishedPageLocalesByExactPath({ payload: payload as never, requestedPath }))
        .resolves.toEqual(['vi'])
      expect(payload.find).toHaveBeenCalledTimes(1)
      const [query] = payload.find.mock.calls[0] as unknown as [Record<string, unknown>]
      expect(query).toMatchObject({ draft: false, fallbackLocale: false, overrideAccess: false })
      expect(query.where).toEqual({ and: [
        { site: { equals: 2 } },
        { pathname: { equals: sourcePath } },
        { _status: { equals: 'published' } },
      ] })
    },
  )

  it('resolves supported locales for another tenant independently', async () => {
    mocks.getCurrentSite.mockResolvedValue({
      id: 3, code: 'wing-side', defaultLocale: 'vi', supportedLocales: ['vi', 'en'],
    })
    const payload = { find: vi.fn(async () => ({ docs: [{ title: 'Published wing-side' }] })) }
    await expect(queryPublishedPageLocalesByExactPath({ payload: payload as never, requestedPath: '/about' }))
      .resolves.toEqual(['vi', 'en'])
  })

  it('does not advertise an absent English translation', async () => {
    const payload = { find: vi.fn(async ({ locale }: { locale: string }) => ({
      docs: locale === 'vi' ? [{ title: 'Published VI' }] : [],
    })) }
    await expect(queryPublishedPageLocalesByExactPath({ payload: payload as never, requestedPath: '/' }))
      .resolves.toEqual(['vi'])
  })

  it('keeps another tenant root unprojected', async () => {
    mocks.getCurrentSite.mockResolvedValue({
      id: 3, code: 'wing-side', defaultLocale: 'vi', supportedLocales: ['vi'],
    })
    const payload = { find: vi.fn(async () => ({ docs: [{ title: 'Other tenant' }] })) }
    await queryPublishedPageLocalesByExactPath({ payload: payload as never, requestedPath: '/' })
    expect(payload.find).toHaveBeenCalledWith(expect.objectContaining({ where: { and: [
      { site: { equals: 3 } }, { pathname: { equals: '/' } }, { _status: { equals: 'published' } },
    ] } }))
  })
})
