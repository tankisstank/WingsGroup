import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ find: vi.fn(), site: { id: 1, code: 'wings-go' } }))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: vi.fn(async () => ({ find: state.find })) }))
vi.mock('@/utilities/siteContext', () => ({
  getCurrentSite: vi.fn(async () => state.site),
  appendSiteWhere: vi.fn(async (where: Record<string, unknown>) => ({
    and: [{ site: { equals: state.site.id } }, where],
  })),
}))
import { getHomepageDepartureCandidates } from '@/tours/queries'

const policy = {
  version: 1 as const,
  routes: [
    {
      key: 'japan',
      labelVi: 'Nhật Bản',
      labelEn: 'Japan',
      minimumWorkingDays: 14,
      markets: ['japan'],
      tourProductIDs: [],
    },
  ],
  calendars: [
    {
      year: 2026,
      holidays: [],
      substituteHolidays: [],
      sourceUrl: 'https://example.test/synthetic',
      preparedBy: 'QA',
      confirmedBy: 'QA reviewer',
      confirmedAt: '2026-11-01T00:00:00Z',
    },
  ],
}
const now = new Date('2026-11-04T03:00:00Z')
const wrapper = {
  id: 90,
  site: 1,
  _status: 'published',
  pathname: '/tour/qa-japan',
  title: 'QA Japan',
}
const doc = (id: number, changes: Record<string, unknown> = {}) => ({
  id,
  _status: 'published',
  site: 1,
  tourProduct: {
    id: 11,
    _status: 'published',
    site: 1,
    market: 'japan',
    title: 'QA Japan',
    slug: 'qa-japan',
    wrapperPage: 90,
  },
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
  state.find.mockReset().mockImplementation(async ({ collection }: { collection: string }) => ({
    docs: collection === 'pages' ? [wrapper] : [],
    hasNextPage: false,
  }))
})

describe('US094 homepage candidate query perimeter', () => {
  it('returns nothing without querying foreign sites or unconfirmed calendars', async () => {
    state.site.code = 'wing-side'
    expect(await getHomepageDepartureCandidates({ locale: 'vi', policy, now })).toEqual([])
    expect(state.find).not.toHaveBeenCalled()
    state.site.code = 'wings-go'
    expect(
      await getHomepageDepartureCandidates({
        locale: 'vi',
        policy: { ...policy, calendars: [] },
        now,
      }),
    ).toEqual([])
    expect(state.find).not.toHaveBeenCalled()
    expect(
      await getHomepageDepartureCandidates({
        locale: 'vi',
        policy: { ...policy, calendars: [{ ...policy.calendars[0], year: 2027 }] },
        now,
      }),
    ).toEqual([])
    expect(state.find).not.toHaveBeenCalled()
  })
  it('enumerates later pages with site/public/assignment/date constraints and no access override', async () => {
    state.find
      .mockResolvedValueOnce({ docs: [doc(1)], hasNextPage: true, nextPage: 2, totalPages: 2 })
      .mockResolvedValueOnce({ docs: [doc(201)], hasNextPage: false, totalPages: 2 })
    const result = await getHomepageDepartureCandidates({ locale: 'en', policy, now })
    expect(result.map((item) => item.id)).toEqual([1, 201])
    expect(state.find).toHaveBeenCalledTimes(3)
    const first = state.find.mock.calls[0][0]
    const second = state.find.mock.calls[1][0]
    expect(first.collection).toBe('tour-departures')
    expect(first.draft).toBe(false)
    expect(first.overrideAccess).toBe(false)
    expect(first.locale).toBe('en')
    expect(first.fallbackLocale).toBe(false)
    expect(first.pagination).toBe(true)
    expect(first.populate?.['tour-products']).toEqual(
      expect.objectContaining({ site: true, _status: true, title: true, market: true, slug: true }),
    )
    expect(second.page).toBe(2)
    const where = JSON.stringify(first.where)
    expect(where).toContain('site')
    expect(where).toContain('published')
    expect(where).toContain('japan')
    expect(where).toContain('departureDate')
  })
  it('does not normalize foreign or unpublished product references into public cards', async () => {
    state.find.mockResolvedValue({
      docs: [
        doc(1),
        doc(4, { site: 2 }),
        doc(5, { _status: 'draft' }),
        doc(2, { tourProduct: { id: 22, _status: 'draft', site: 1, market: 'japan' } }),
        doc(3, { tourProduct: { id: 33, _status: 'published', site: 2, market: 'japan' } }),
      ],
      hasNextPage: false,
    })
    expect(
      (await getHomepageDepartureCandidates({ locale: 'vi', policy, now })).map((item) => item.id),
    ).toEqual([1])
  })
  it('re-reads and normalizes fresh commerce each request', async () => {
    state.find.mockResolvedValue({ docs: [doc(1)], hasNextPage: false })
    const first = await getHomepageDepartureCandidates({ locale: 'vi', policy, now })
    expect(first[0].priceFrom).toBe(2345)
    state.find.mockResolvedValue({
      docs: [doc(1, { priceFrom: 2500, expiresAt: '2026-11-03T00:00:00Z' })],
      hasNextPage: false,
    })
    const next = await getHomepageDepartureCandidates({ locale: 'vi', policy, now })
    expect(state.find).toHaveBeenCalledTimes(2)
    expect(next[0]?.priceFrom ?? null).toBeNull()
  })

  it('fills missing EN facts from the same published VI departure without copying title, marketing or commerce', async () => {
    const english = doc(1, {
      airline: '',
      departureCity: '',
      tourProduct: { ...doc(1).tourProduct, title: 'English title' },
      promoLabel: null,
      urgencyLabel: 'English urgency',
      ctaLabelOverride: 'English CTA',
    })
    const vietnamese = doc(1, {
      airline: 'Vietnam Airlines',
      departureCity: 'Hà Nội',
      tourProduct: {
        id: 11,
        _status: 'published',
        site: 1,
        market: 'japan',
        title: 'Tên tour Việt',
      },
      priceFrom: 1,
      isFeatured: true,
      promoLabel: 'PRIVATE VI PROMO',
      urgencyLabel: 'PRIVATE VI URGENCY',
      ctaLabelOverride: 'PRIVATE VI CTA',
    })
    state.find
      .mockResolvedValueOnce({ docs: [english], hasNextPage: false })
      .mockResolvedValueOnce({ docs: [vietnamese], hasNextPage: false })

    const result = await getHomepageDepartureCandidates({ locale: 'en', policy, now })

    expect(result).toHaveLength(1)
    expect(result[0].airline).toBe('Vietnam Airlines')
    expect(result[0].departureCity).toBe('Hà Nội')
    expect(result[0].tourProduct).toMatchObject({ id: 11, title: 'English title' })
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
    state.find
      .mockResolvedValueOnce({ docs: [doc(1, { airline: '' })], hasNextPage: false })
      .mockResolvedValueOnce({
        docs: [doc(1, { airline: 'INVALID FALLBACK', ...changes })],
        hasNextPage: false,
      })

    const result = await getHomepageDepartureCandidates({ locale: 'en', policy, now })

    expect(result[0].airline).toBe('')
    expect(JSON.stringify(result)).not.toContain('INVALID FALLBACK')
    expect(JSON.stringify(result)).not.toContain('Wrong product')
  })

  it('preserves populated English facts and title when another fact needs fallback', async () => {
    state.find
      .mockResolvedValueOnce({
        docs: [
          doc(1, {
            airline: 'English airline',
            departureCity: '',
            tourProduct: { ...doc(1).tourProduct, title: 'English title' },
          }),
        ],
        hasNextPage: false,
      })
      .mockResolvedValueOnce({
        docs: [doc(1, { airline: 'VI airline' })],
        hasNextPage: false,
      })

    const result = await getHomepageDepartureCandidates({ locale: 'en', policy, now })

    expect(result[0].airline).toBe('English airline')
    expect(result[0].departureCity).toBe('Hà Nội')
    expect(result[0].tourProduct).toMatchObject({ title: 'English title' })
  })

  it.each([null, '', '   '])(
    'omits untranslated English products with title %j without fetching VI copy',
    async (title) => {
      state.find.mockResolvedValueOnce({
        docs: [doc(1, { tourProduct: { ...doc(1).tourProduct, title } })],
        hasNextPage: false,
      })
      expect(await getHomepageDepartureCandidates({ locale: 'en', policy, now })).toEqual([])
      expect(state.find).toHaveBeenCalledTimes(1)
    },
  )

  it.each([
    null,
    { ...wrapper, title: null },
    { ...wrapper, title: '   ' },
    { ...wrapper, site: 2 },
    { ...wrapper, _status: 'draft' },
    { ...wrapper, pathname: '/tour/other' },
  ])('omits English cards with unavailable wrapper %j', async (unavailable) => {
    state.find
      .mockResolvedValueOnce({ docs: [doc(1)], hasNextPage: false })
      .mockResolvedValueOnce({ docs: unavailable ? [unavailable] : [], hasNextPage: false })
    expect(await getHomepageDepartureCandidates({ locale: 'en', policy, now })).toEqual([])
    const query = state.find.mock.calls[1][0]
    expect(query).toMatchObject({
      collection: 'pages',
      locale: 'en',
      fallbackLocale: false,
      draft: false,
      overrideAccess: false,
      depth: 0,
      pagination: false,
    })
    expect(query.where.and).toEqual([
      { id: { in: [90] } },
      { site: { equals: 1 } },
      { _status: { equals: 'published' } },
    ])
  })

  it('batches wrapper availability without truncating later English candidates', async () => {
    const products = Array.from({ length: 201 }, (_, index) => ({
      ...doc(index + 1).tourProduct,
      id: index + 1000,
      slug: `tour-${index}`,
      wrapperPage: index + 2000,
    }))
    const wrappers = products.map((product) => ({
      ...wrapper,
      id: product.wrapperPage,
      pathname: `/tour/${product.slug}`,
    }))
    state.find
      .mockResolvedValueOnce({
        docs: products.map((product, index) => doc(index + 1, { tourProduct: product })),
        hasNextPage: false,
      })
      .mockResolvedValueOnce({ docs: wrappers.slice(0, 200) })
      .mockResolvedValueOnce({ docs: wrappers.slice(200) })
    const result = await getHomepageDepartureCandidates({ locale: 'en', policy, now })
    expect(result).toHaveLength(201)
    expect(result[200].id).toBe(201)
    expect(state.find.mock.calls[1][0].where.and[0].id.in).toHaveLength(200)
    expect(state.find.mock.calls[2][0].where.and[0].id.in).toEqual([2200])
  })

  it('accepts populated wrapper relations and omits products without a wrapper', async () => {
    state.find.mockResolvedValueOnce({
      docs: [
        doc(1, { tourProduct: { ...doc(1).tourProduct, wrapperPage: { id: 90 } } }),
        doc(2, { tourProduct: { ...doc(2).tourProduct, wrapperPage: null } }),
      ],
      hasNextPage: false,
    })
    const result = await getHomepageDepartureCandidates({ locale: 'en', policy, now })
    expect(result.map((candidate) => candidate.id)).toEqual([1])
    expect(state.find.mock.calls[1][0].where.and[0].id.in).toEqual([90])
  })
})
