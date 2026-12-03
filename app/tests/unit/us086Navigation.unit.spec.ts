import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: vi.fn() }))
vi.mock('@/utilities/siteContext', () => ({
  appendSiteWhere: vi.fn(async (where: unknown) => ({ and: [{ site: { equals: 7 } }, where] })),
  getCurrentSite: vi.fn(async () => ({ id: 7, code: 'wings-go' })),
}))

import { getPayload } from 'payload'
import { getWingsGoScheduleSnapshot } from '@/tours/wingsGoSchedule'
import { queryWingsGoTourCatalog } from '@/tours/wingsGoCatalog'

const now = new Date('2026-11-06T00:00:00Z')
const wrapper = {
  id: 90,
  site: 7,
  _status: 'published',
  pathname: '/tour/seoul',
  title: 'Seoul journey',
}
const product = {
  id: 10,
  site: 7,
  _status: 'published',
  slug: 'seoul',
  title: 'Seoul journey',
  wrapperPage: 90,
  market: 'korea',
  durationDays: 5,
  durationNights: 4,
}
const departure = {
  id: 100,
  site: 7,
  _status: 'published',
  tourProduct: product,
  departureDate: '2026-12-01T00:00:00Z',
  airline: 'Vietnam Airlines',
  departureCity: 'Hà Nội',
  priceFrom: 15000000,
  currency: 'VND',
  verifiedAt: '2026-11-01T00:00:00Z',
  expiresAt: '2026-11-15T00:00:00Z',
  availabilityStatus: 'open',
}

beforeEach(() => vi.clearAllMocks())

describe('US086 public tour locale availability', () => {
  it.each([
    { label: 'untranslated', change: { title: null } },
    { label: 'blank', change: { title: '   ' } },
    { label: 'draft', change: { _status: 'draft' } },
    { label: 'other tenant', change: { site: 8 } },
    { label: 'wrong route', change: { pathname: '/tour/another-tour' } },
  ])('does not emit a catalog English link with a $label wrapper', async ({ change }) => {
    const payload = {
      find: vi.fn(async ({ collection }: { collection: string }) => ({ docs:
        collection === 'pages' ? [{ ...wrapper, ...change }] :
          collection === 'tour-products' ? [product] :
            collection === 'tour-departures' ? [{ ...departure, tourProduct: 10 }] : [],
      })),
    }
    const catalog = await queryWingsGoTourCatalog({
      locale: 'en', now, payload: payload as never,
      site: { id: 7, code: 'wings-go' },
      page: { id: 1, site: 7, wingsGoTourCatalog: { enabled: true } },
    })
    expect(catalog.featured).toEqual([])
    expect(catalog.all).toEqual([])
    expect(catalog.hero).toEqual([])
    expect(catalog.markets).toEqual([])
  })

  it('keeps translated schedule rows, factual airline/city fallback and inquiry context', async () => {
    const find = vi.fn(async ({ collection, locale }: { collection: string; locale?: string }) => {
      if (collection === 'pages') return { docs: [wrapper] }
      if (collection === 'tour-departures' && locale === 'vi') {
        return { docs: [{ id: 100, airline: 'VIETJET AIR (VJ)', departureCity: 'Hà Nội' }] }
      }
      return { docs: [{ ...departure, airline: null, departureCity: null }], hasNextPage: false }
    })
    vi.mocked(getPayload).mockResolvedValue({ find } as never)
    const snapshot = await getWingsGoScheduleSnapshot({ locale: 'en', now })
    expect(snapshot?.tours['10'].href).toBe('/en/tour/seoul')
    expect(snapshot?.rows).toHaveLength(1)
    expect(snapshot?.rows[0].airline).toEqual({ key: 'VJ', label: 'Vietjet Air' })
    expect(snapshot?.rows[0].departureCityCode).toBe('HAN')
    expect(snapshot?.rows[0].ctaHref).toContain('departureId=100')
    expect(snapshot?.rows[0].canHoldSeat).toBe(true)
    expect(find.mock.calls.filter(([args]) => args.collection === 'pages')[0][0])
      .toMatchObject({ fallbackLocale: false, locale: 'en', draft: false })
  })

  it.each([
    { label: 'missing product translation', productChange: { title: null }, wrapperChange: {} },
    { label: 'missing wrapper translation', productChange: {}, wrapperChange: { title: null } },
    { label: 'cross-site wrapper', productChange: {}, wrapperChange: { site: 8 } },
    { label: 'draft wrapper', productChange: {}, wrapperChange: { _status: 'draft' } },
    { label: 'mismatched wrapper path', productChange: {}, wrapperChange: { pathname: '/tour/old' } },
  ])('omits English schedule rows with $label', async ({ productChange, wrapperChange }) => {
    const find = vi.fn(async ({ collection }: { collection: string }) => ({
      docs: collection === 'pages'
        ? [{ ...wrapper, ...wrapperChange }]
        : [{ ...departure, tourProduct: { ...product, ...productChange } }],
      hasNextPage: false,
    }))
    vi.mocked(getPayload).mockResolvedValue({ find } as never)
    const snapshot = await getWingsGoScheduleSnapshot({ locale: 'en', now })
    expect(snapshot?.rows).toEqual([])
    expect(snapshot?.tours).toEqual({})
    expect(snapshot?.marketCards).toEqual([])
    expect(find.mock.calls.some(([args]) => args.collection === 'tour-products')).toBe(false)
  })

  it('preserves Vietnamese schedule availability without requiring an English wrapper', async () => {
    const find = vi.fn(async () => ({ docs: [departure], hasNextPage: false }))
    vi.mocked(getPayload).mockResolvedValue({ find } as never)
    const snapshot = await getWingsGoScheduleSnapshot({ locale: 'vi', now })
    expect(snapshot?.rows).toHaveLength(1)
    expect(snapshot?.tours['10'].href).toBe('/tour/seoul')
    expect(find).toHaveBeenCalledTimes(1)
  })
})
