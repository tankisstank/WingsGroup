import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ find: vi.fn(), site: { id: 1, code: 'wings-go' } }))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: vi.fn(async () => ({ find: state.find })) }))
vi.mock('@/utilities/siteContext', () => ({
  getCurrentSite: vi.fn(async () => state.site),
  appendSiteWhere: vi.fn(async (where: Record<string, unknown>) => ({ and: [{ site: { equals: state.site.id } }, where] })),
}))
import { getHomepageDepartureCandidates } from '@/tours/queries'

const policy = {
  version: 1 as const,
  routes: [{ key: 'japan', labelVi: 'Nhật Bản', labelEn: 'Japan', minimumWorkingDays: 14, markets: ['japan'], tourProductIDs: [] }],
  calendars: [{ year: 2026, holidays: [], substituteHolidays: [], sourceUrl: 'https://example.test/synthetic', preparedBy: 'QA', confirmedBy: 'QA reviewer', confirmedAt: '2026-11-01T00:00:00Z' }],
}
const now = new Date('2026-11-04T03:00:00Z')
const doc = (id: number, changes: Record<string, unknown> = {}) => ({
  id,
  _status: 'published',
  site: 1,
  tourProduct: { id: 11, _status: 'published', site: 1, market: 'japan', title: 'QA Japan' },
  departureDate: '2026-12-02T00:00:00Z',
  airline: 'QA airline',
  departureCity: 'Hà Nội',
  currency: 'USD',
  priceFrom: 2345,
  commerceVerified: true,
  verifiedAt: '2026-11-01T00:00:00Z',
  expiresAt: '2027-01-01T00:00:00Z',
  ...changes,
})
beforeEach(() => {
  state.site = { id: 1, code: 'wings-go' }
  state.find.mockReset().mockResolvedValue({ docs: [], hasNextPage: false })
})

describe('US094 homepage candidate query perimeter', () => {
  it('returns nothing without querying foreign sites or unconfirmed calendars', async () => {
    state.site.code = 'wing-side'
    expect(await getHomepageDepartureCandidates({ locale: 'vi', policy, now })).toEqual([])
    expect(state.find).not.toHaveBeenCalled()
    state.site.code = 'wings-go'
    expect(await getHomepageDepartureCandidates({ locale: 'vi', policy: { ...policy, calendars: [] }, now })).toEqual([])
    expect(state.find).not.toHaveBeenCalled()
    expect(await getHomepageDepartureCandidates({ locale: 'vi', policy: { ...policy, calendars: [{ ...policy.calendars[0], year: 2027 }] }, now })).toEqual([])
    expect(state.find).not.toHaveBeenCalled()
  })
  it('enumerates later pages with site/public/assignment/date constraints and no access override', async () => {
    state.find.mockResolvedValueOnce({ docs: [doc(1)], hasNextPage: true, nextPage: 2, totalPages: 2 })
      .mockResolvedValueOnce({ docs: [doc(201)], hasNextPage: false, totalPages: 2 })
    const result = await getHomepageDepartureCandidates({ locale: 'en', policy, now })
    expect(result.map((item) => item.id)).toEqual([1, 201])
    expect(state.find).toHaveBeenCalledTimes(2)
    const first = state.find.mock.calls[0][0]
    const second = state.find.mock.calls[1][0]
    expect(first.collection).toBe('tour-departures')
    expect(first.draft).toBe(false)
    expect(first.overrideAccess).toBe(false)
    expect(first.locale).toBe('en')
    expect(first.fallbackLocale).toBe(false)
    expect(first.pagination).toBe(true)
    expect(first.populate?.['tour-products']).toEqual(expect.objectContaining({ site: true, _status: true, title: true, market: true, slug: true }))
    expect(second.page).toBe(2)
    const where = JSON.stringify(first.where)
    expect(where).toContain('site')
    expect(where).toContain('published')
    expect(where).toContain('japan')
    expect(where).toContain('departureDate')
  })
  it('does not normalize foreign or unpublished product references into public cards', async () => {
    state.find.mockResolvedValue({ docs: [doc(1), doc(4, { site: 2 }), doc(5, { _status: 'draft' }), doc(2, { tourProduct: { id: 22, _status: 'draft', site: 1, market: 'japan' } }), doc(3, { tourProduct: { id: 33, _status: 'published', site: 2, market: 'japan' } })], hasNextPage: false })
    expect((await getHomepageDepartureCandidates({ locale: 'vi', policy, now })).map((item) => item.id)).toEqual([1])
  })
  it('re-reads and normalizes fresh commerce each request', async () => {
    state.find.mockResolvedValue({ docs: [doc(1)], hasNextPage: false })
    const first = await getHomepageDepartureCandidates({ locale: 'vi', policy, now })
    expect(first[0].priceFrom).toBe(2345)
    state.find.mockResolvedValue({ docs: [doc(1, { priceFrom: 2500, expiresAt: '2026-11-03T00:00:00Z' })], hasNextPage: false })
    const next = await getHomepageDepartureCandidates({ locale: 'vi', policy, now })
    expect(state.find).toHaveBeenCalledTimes(2)
    expect(next[0]?.priceFrom ?? null).toBeNull()
  })

  it('fills missing EN facts and title from the same published VI departure without copying marketing or commerce', async () => {
    const english = doc(1, {
      airline: '',
      departureCity: '',
      tourProduct: { id: 11, _status: 'published', site: 1, market: 'japan', title: '' },
      promoLabel: null,
      urgencyLabel: 'English urgency',
      ctaLabelOverride: 'English CTA',
    })
    const vietnamese = doc(1, {
      airline: 'Vietnam Airlines',
      departureCity: 'Hà Nội',
      tourProduct: { id: 11, _status: 'published', site: 1, market: 'japan', title: 'Tên tour Việt' },
      priceFrom: 1,
      isFeatured: true,
      promoLabel: 'PRIVATE VI PROMO',
      urgencyLabel: 'PRIVATE VI URGENCY',
      ctaLabelOverride: 'PRIVATE VI CTA',
    })
    state.find.mockResolvedValueOnce({ docs: [english], hasNextPage: false })
      .mockResolvedValueOnce({ docs: [vietnamese], hasNextPage: false })

    const result = await getHomepageDepartureCandidates({ locale: 'en', policy, now })

    expect(result).toHaveLength(1)
    expect(result[0].airline).toBe('Vietnam Airlines')
    expect(result[0].departureCity).toBe('Hà Nội')
    expect(result[0].tourProduct).toMatchObject({ id: 11, title: 'Tên tour Việt' })
    expect(result[0].priceFrom).toBe(2345)
    expect(result[0].isFeatured).not.toBe(true)
    expect(result[0].promoLabel).toBeNull()
    expect(result[0].urgencyLabel).toBe('English urgency')
    expect(result[0].ctaLabelOverride).toBe('English CTA')
    const fallback = state.find.mock.calls[1][0]
    expect(fallback.locale).toBe('vi')
    expect(fallback.overrideAccess).toBe(false)
    expect(fallback.draft).toBe(false)
    expect(JSON.stringify(fallback.where)).toContain('published')
    expect(JSON.stringify(fallback.where)).toContain('site')
    expect(JSON.stringify(fallback.where)).toContain('japan')
  })

  it.each([
    { site: 2 },
    { _status: 'draft' },
    { tourProduct: { id: 22, site: 1, _status: 'published', title: 'Wrong product' } },
    { tourProduct: { id: 11, site: 2, _status: 'published', title: 'Foreign product' } },
    { tourProduct: { id: 11, site: 1, _status: 'draft', title: 'Draft product' } },
  ])('rejects invalid VI fallback references: %j', async (changes) => {
    state.find.mockResolvedValueOnce({ docs: [doc(1, { airline: '' })], hasNextPage: false })
      .mockResolvedValueOnce({ docs: [doc(1, { airline: 'INVALID FALLBACK', ...changes })], hasNextPage: false })

    const result = await getHomepageDepartureCandidates({ locale: 'en', policy, now })

    expect(result[0].airline).toBe('')
    expect(JSON.stringify(result)).not.toContain('INVALID FALLBACK')
    expect(JSON.stringify(result)).not.toContain('Wrong product')
  })

  it('preserves populated English facts and title when another fact needs fallback', async () => {
    state.find.mockResolvedValueOnce({
      docs: [doc(1, {
        airline: 'English airline',
        departureCity: '',
        tourProduct: { id: 11, site: 1, _status: 'published', market: 'japan', title: 'English title' },
      })],
      hasNextPage: false,
    }).mockResolvedValueOnce({
      docs: [doc(1, { airline: 'VI airline' })],
      hasNextPage: false,
    })

    const result = await getHomepageDepartureCandidates({ locale: 'en', policy, now })

    expect(result[0].airline).toBe('English airline')
    expect(result[0].departureCity).toBe('Hà Nội')
    expect(result[0].tourProduct).toMatchObject({ title: 'English title' })
  })
})
