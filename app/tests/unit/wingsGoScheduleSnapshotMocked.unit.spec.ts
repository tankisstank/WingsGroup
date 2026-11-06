import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  find: vi.fn(),
  getCurrentSite: vi.fn(async () => ({ code: 'wings-go', id: 7 })),
  siteID: 7,
}))

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: vi.fn(async () => ({ find: mocks.find })) }))
vi.mock('@/utilities/siteContext', () => ({
  appendSiteWhere: vi.fn(async (where?: Record<string, unknown>) => ({
    and: [{ site: { equals: mocks.siteID } }, where],
  })),
  getCurrentSite: () => mocks.getCurrentSite(),
}))

import { getResolvedScheduleData } from '@/tours/queries'
import { getWingsGoScheduleSnapshot } from '@/tours/wingsGoSchedule'

describe('US-093 Phase 1A - Schedule Snapshot & Integration Contracts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('reads > 200 departures across multiple pages without truncation, sorted and deduplicated', async () => {
    // Page 1: 250 departures (id 1..250), hasNextPage: true
    // Page 2: 20 departures (id 245..264) with overlapping 245..250 to test dedupe, hasNextPage: false
    const page1Docs = Array.from({ length: 250 }, (_, i) => ({
      id: `dep-${i + 1}`,
      departureDate: `2027-05-${String((i % 20) + 1).padStart(2, '0')}T00:00:00.000Z`,
      commerceVerified: true,
      availabilityStatus: 'open',
      priceFrom: 15000000 + i * 10000,
      currency: 'VND',
      tourProduct: {
        id: `tour-${(i % 10) + 1}`,
        _status: 'published',
        site: 7,
        slug: `tour-slug-${(i % 10) + 1}`,
        title: `Tour ${(i % 10) + 1}`,
        market: 'japan',
        heroMedia: { id: 10, site: 7, url: '/media/japan.jpg', alt: 'Japan' },
      },
    }))

    const page2Docs = Array.from({ length: 20 }, (_, i) => {
      const idNum = 245 + i
      return {
        id: `dep-${idNum}`,
        departureDate: `2027-06-${String((i % 20) + 1).padStart(2, '0')}T00:00:00.000Z`,
        commerceVerified: true,
        availabilityStatus: 'open',
        priceFrom: 18000000,
        currency: 'VND',
        tourProduct: {
          id: `tour-page2`,
          _status: 'published',
          site: 7,
          slug: 'tour-page2',
          title: 'Tour Page 2',
          market: 'korea',
          heroMedia: { id: 11, site: 7, url: '/media/korea.jpg', alt: 'Korea' },
        },
      }
    })

    mocks.find.mockImplementation(async (options: any) => {
      if (options.collection === 'tour-departures') {
        if (options.page === 1) {
          return { docs: page1Docs, hasNextPage: true, totalDocs: 264 }
        }
        if (options.page === 2) {
          return { docs: page2Docs, hasNextPage: false, totalDocs: 264 }
        }
      }
      return { docs: [] }
    })

    const snapshot = await getWingsGoScheduleSnapshot({
      locale: 'vi',
      now: new Date('2027-01-01T00:00:00.000Z'),
    })

    expect(snapshot).not.toBeNull()
    // 250 in page 1 + 20 in page 2 - 6 overlapping (245..250) = 264 total unique rows
    expect(snapshot?.rows.length).toBe(264)
    for (const [query] of mocks.find.mock.calls) {
      if (query.collection === 'tour-departures') {
        expect(query.populate['tour-products']).not.toHaveProperty('wrapperPage')
      }
    }
    // Check pagination was called with page 1 and page 2
    expect(mocks.find).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        pagination: true,
        limit: 250,
      }),
    )
    expect(mocks.find).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 2,
        pagination: true,
        limit: 250,
      }),
    )
    // Check rows are sorted by departureDay then id
    for (let i = 1; i < snapshot!.rows.length; i++) {
      const prev = snapshot!.rows[i - 1]
      const curr = snapshot!.rows[i]
      const cmp = prev.departureDay.localeCompare(curr.departureDay)
      expect(cmp <= 0).toBe(true)
      if (cmp === 0) {
        expect(prev.id.localeCompare(curr.id) <= 0).toBe(true)
      }
    }
  })

  it('filters out draft or foreign-site products; sets foreign-site media to null; keeps valid media without _status', async () => {
    const rawDepartures = [
      // 1. Valid product + valid media without _status (Media collection has no _status)
      {
        id: 'dep-valid',
        departureDate: '2027-07-01T00:00:00.000Z',
        commerceVerified: true,
        availabilityStatus: 'open',
        priceFrom: 20000000,
        currency: 'VND',
        tourProduct: {
          id: 'tour-1',
          _status: 'published',
          site: 7, // same site
          slug: 'tour-valid',
          title: 'Hành trình hợp lệ',
          market: 'japan',
          heroMedia: {
            id: 101,
            site: 7, // same site
            url: 'https://cdn.example.com/japan.jpg',
            alt: 'Japan Tour',
            // Note: Media collection has NO _status property!
          },
          editorialBadges: [{ kind: 'hot', label: 'Tour hot' }],
        },
      },
      // 2. Product is draft -> excluded in public mode
      {
        id: 'dep-draft-product',
        departureDate: '2027-07-02T00:00:00.000Z',
        commerceVerified: true,
        tourProduct: {
          id: 'tour-draft',
          _status: 'draft',
          site: 7,
          slug: 'tour-draft',
          title: 'Tour Draft',
        },
      },
      // 3. Product belongs to different site (e.g. site 3) -> excluded
      {
        id: 'dep-foreign-product',
        departureDate: '2027-07-03T00:00:00.000Z',
        commerceVerified: true,
        tourProduct: {
          id: 'tour-foreign',
          _status: 'published',
          site: 3,
          slug: 'tour-foreign',
          title: 'Tour Foreign',
        },
      },
      // 4. Product valid, but heroMedia belongs to foreign site -> media becomes null, tour kept
      {
        id: 'dep-foreign-media',
        departureDate: '2027-07-04T00:00:00.000Z',
        commerceVerified: true,
        availabilityStatus: 'limited',
        priceFrom: 25000000,
        currency: 'VND',
        tourProduct: {
          id: 'tour-foreign-media',
          _status: 'published',
          site: 7,
          slug: 'tour-foreign-media',
          title: 'Tour Foreign Media',
          market: 'korea',
          heroMedia: {
            id: 202,
            site: 99, // foreign site!
            url: 'https://cdn.example.com/foreign.jpg',
          },
        },
      },
      // 5. Primitive relation id or deleted product relation (null/number) -> safely skipped
      {
        id: 'dep-primitive-relation',
        departureDate: '2027-07-05T00:00:00.000Z',
        commerceVerified: true,
        tourProduct: 9999, // primitive ID, unpopulated
      },
      {
        id: 'dep-null-relation',
        departureDate: '2027-07-06T00:00:00.000Z',
        commerceVerified: true,
        tourProduct: null, // deleted relation
      },
    ]

    mocks.find.mockResolvedValueOnce({ docs: rawDepartures, hasNextPage: false })

    const snapshot = await getWingsGoScheduleSnapshot({
      locale: 'vi',
      now: new Date('2027-01-01T00:00:00.000Z'),
    })

    expect(snapshot).not.toBeNull()
    // Only dep-valid and dep-foreign-media are included
    expect(snapshot?.rows.map((r) => r.id)).toEqual(['dep-valid', 'dep-foreign-media'])

    // Media on tour-1 is preserved even without _status
    const tour1 = snapshot?.tours['tour-1']
    expect(tour1?.media).toEqual({
      url: 'https://cdn.example.com/japan.jpg',
      alt: 'Japan Tour',
    })
    expect(tour1?.badges).toEqual([{ kind: 'hot', label: 'Tour hot' }])
    expect(tour1?.hasHot).toBe(true)

    // Media on tour-foreign-media was stripped to null
    const tourForeignMedia = snapshot?.tours['tour-foreign-media']
    expect(tourForeignMedia?.media).toBeNull()
  })

  it('omits untranslated EN tours without falling back to VI marketing content', async () => {
    // EN query returns a departure whose product has no EN title
    const enDepartures = [
      {
        id: 'dep-d11',
        departureDate: '2027-08-10T00:00:00.000Z',
        commerceVerified: true,
        availabilityStatus: 'open',
        priceFrom: 30000000,
        currency: 'VND',
        tourProduct: {
          id: 'tour-d11',
          _status: 'published',
          site: 7,
          slug: 'tour-d11',
          title: '', // Missing EN title!
          market: 'china',
          heroMedia: { id: 301, site: 7, url: '/china.jpg' },
          editorialBadges: [
            { kind: 'specialized', label: { en: 'Expert Guide', vi: 'Hướng dẫn viên chuyên gia' } },
          ],
        },
      },
    ]

    mocks.find.mockImplementation(async (options: any) => {
      if (options.collection === 'tour-departures') {
        return { docs: enDepartures, hasNextPage: false }
      }
      if (options.collection === 'tour-products' && options.locale === 'vi') {
        // Return VI fallback content for tour-d11
        return {
          docs: [
            {
              id: 'tour-d11',
              title: 'Bắc Kinh - Vạn Lý Trường Thành (Tiếng Việt)',
              editorialBadges: [
                { kind: 'specialized', label: 'Nhãn Tiếng Việt không được lọt' },
              ],
            },
          ],
        }
      }
      return { docs: [] }
    })

    const snapshot = await getWingsGoScheduleSnapshot({
      locale: 'en',
      now: new Date('2027-01-01T00:00:00.000Z'),
    })

    expect(snapshot).not.toBeNull()
    expect(snapshot?.tours['tour-d11']).toBeUndefined()
    expect(snapshot?.rows).toEqual([])
    expect(mocks.find).not.toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'tour-products', locale: 'vi' }),
    )
  })

  it('preserves getResolvedScheduleData behavior for homepage with empty, past-only, and future departures', async () => {
    // 1. Empty departures
    mocks.find.mockResolvedValueOnce({ docs: [] })
    const emptyResult = await getResolvedScheduleData({ draft: false, locale: 'vi' })
    expect(emptyResult.departures).toEqual([])
    expect(emptyResult.heroStats.lowestPrice).toBeNull()
    expect(emptyResult.heroStats.openCount).toBe(0)

    // 2. Past-only departures (fallback preserved per D2!)
    const pastDocs = [
      {
        id: 'past-1',
        departureDate: '2020-01-01T00:00:00.000Z',
        commerceVerified: true,
        priceFrom: 12000000,
        currency: 'VND',
      },
    ]
    mocks.find.mockResolvedValueOnce({ docs: pastDocs })
    const pastResult = await getResolvedScheduleData({ draft: false, locale: 'vi' })
    // Fallback allows departures to be displayed for past-only
    expect(pastResult.departures.length).toBe(1)
    expect(pastResult.heroStats.lowestPrice).toBe(12000000)

    // 3. Future departures
    const futureDocs = [
      {
        id: 'future-1',
        departureDate: '2029-01-01T00:00:00.000Z',
        commerceVerified: true,
        priceFrom: 19000000,
        currency: 'VND',
      },
      {
        id: 'future-2-invalid-price',
        departureDate: '2029-01-05T00:00:00.000Z',
        commerceVerified: true,
        priceFrom: 0, // price 0 filtered by getLowestPrice
        currency: 'VND',
      },
    ]
    mocks.find.mockResolvedValueOnce({ docs: futureDocs })
    const futureResult = await getResolvedScheduleData({ draft: false, locale: 'vi' })
    expect(futureResult.departures.length).toBe(2)
    // Lowest price skips 0 and returns 19000000
    expect(futureResult.heroStats.lowestPrice).toBe(19000000)
    expect(futureResult.heroStats.openCount).toBe(2)
  })

  it('fails closed and does not query data when now is invalid or site is missing', async () => {
    // 1. Invalid now
    const invalidNowSnapshot = await getWingsGoScheduleSnapshot({
      now: new Date('invalid date'),
    })
    expect(invalidNowSnapshot).not.toBeNull()
    expect(invalidNowSnapshot?.rows).toEqual([])
    expect(mocks.find).not.toHaveBeenCalled()

    // 2. Missing site
    mocks.getCurrentSite.mockResolvedValueOnce(null as any)
    const noSiteSnapshot = await getWingsGoScheduleSnapshot({
      now: new Date('2027-01-01T00:00:00.000Z'),
    })
    expect(noSiteSnapshot).not.toBeNull()
    expect(noSiteSnapshot?.rows).toEqual([])
    expect(mocks.find).not.toHaveBeenCalled()
  })

  it('uses copy.marketOther for other market in VI ("Thị trường khác") and EN ("Other destinations")', async () => {
    const otherDepartures = [
      {
        id: 'dep-other',
        departureDate: '2027-05-10T00:00:00.000Z',
        commerceVerified: true,
        availabilityStatus: 'open',
        priceFrom: 15000000,
        currency: 'VND',
        tourProduct: {
          id: 'tour-other',
          _status: 'published',
          site: 7,
          slug: 'tour-other',
          title: 'Tour Other',
          wrapperPage: 'wrapper-other',
          market: 'other',
        },
      },
    ]

    mocks.find.mockImplementation(async (options: any) => {
      if (options.collection === 'pages') {
        return { docs: [{
          id: 'wrapper-other',
          site: 7,
          _status: 'published',
          pathname: '/tour/tour-other',
          title: 'Other destinations tour',
        }] }
      }
      return { docs: otherDepartures, hasNextPage: false }
    })

    const snapshotVi = await getWingsGoScheduleSnapshot({
      locale: 'vi',
      now: new Date('2027-01-01T00:00:00.000Z'),
    })
    const marketVi = snapshotVi?.markets.find((m) => m.value === 'other')
    expect(marketVi?.label).toBe('Thị trường khác')

    const snapshotEn = await getWingsGoScheduleSnapshot({
      locale: 'en',
      now: new Date('2027-01-01T00:00:00.000Z'),
    })
    const marketEn = snapshotEn?.markets.find((m) => m.value === 'other')
    expect(marketEn?.label).toBe('Other destinations')
  })

  it('updates verifiedDay for verified departures that are sold-out or quote due to missing price', async () => {
    const testNow = new Date('2027-01-20T00:00:00.000Z')
    const expiresAt = '2027-01-30T00:00:00.000Z'
    const docs = [
      // 1. Verified but sold out
      {
        id: 'dep-soldout',
        departureDate: '2027-05-10T00:00:00.000Z',
        commerceVerified: true,
        verifiedAt: '2027-01-15T08:30:00.000Z',
        expiresAt,
        availabilityStatus: 'sold-out',
        priceFrom: 15000000,
        currency: 'VND',
        tourProduct: {
          id: 'tour-1',
          _status: 'published',
          site: 7,
          slug: 'tour-1',
          title: 'Tour 1',
          market: 'japan',
        },
      },
      // 2. Verified but missing price -> quote
      {
        id: 'dep-noprice',
        departureDate: '2027-05-12T00:00:00.000Z',
        commerceVerified: true,
        verifiedAt: '2027-01-16T10:00:00.000Z',
        expiresAt,
        availabilityStatus: 'open',
        priceFrom: null,
        currency: 'VND',
        tourProduct: {
          id: 'tour-2',
          _status: 'published',
          site: 7,
          slug: 'tour-2',
          title: 'Tour 2',
          market: 'japan',
        },
      },
    ]

    mocks.find.mockResolvedValue({ docs, hasNextPage: false })

    const snapshot = await getWingsGoScheduleSnapshot({
      locale: 'vi',
      now: testNow,
    })

    // verifiedDay computed from latest verifiedAt ('2027-01-16T10:00:00.000Z' -> '2027-01-16')
    expect(snapshot?.stats.verifiedDay).toBe('2027-01-16')
  })
})

describe('US-093 schedule wrapper population and EN public visibility', () => {
  const wrapper = {
    id: 'wrapper-test',
    site: 7,
    _status: 'published',
    pathname: '/tour/tour-test',
    title: 'English tour page',
  }
  const departure = {
    id: 'dep-test',
    departureDate: '2027-02-10T00:00:00.000Z',
    airline: 'Vietnam Airlines',
    departureCity: 'hanoi',
    tourProduct: {
      id: 'tour-test',
      site: 7,
      _status: 'published',
      slug: 'tour-test',
      title: 'English tour',
      wrapperPage: wrapper.id,
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each([
    { locale: 'vi' as const, draft: false, requestsWrapper: false },
    { locale: 'vi' as const, draft: true, requestsWrapper: false },
    { locale: 'en' as const, draft: true, requestsWrapper: false },
    { locale: 'en' as const, draft: false, requestsWrapper: true },
  ])('requests wrapperPage=$requestsWrapper for $locale with draft=$draft', async ({
    locale,
    draft,
    requestsWrapper,
  }) => {
    mocks.find.mockImplementation(async (options: any) => ({
      docs: options.collection === 'pages' ? [wrapper] : [departure],
      hasNextPage: false,
    }))

    const snapshot = await getWingsGoScheduleSnapshot({
      locale,
      draft,
      now: new Date('2027-01-01T00:00:00.000Z'),
    })

    expect(snapshot?.rows.map((row) => row.id)).toEqual(['dep-test'])
    const departureQueries = mocks.find.mock.calls
      .map(([options]) => options)
      .filter((options) => options.collection === 'tour-departures')
    expect(departureQueries).toHaveLength(1)
    const populatedProduct = departureQueries[0].populate['tour-products']
    if (requestsWrapper) {
      expect(populatedProduct).toHaveProperty('wrapperPage', true)
    } else {
      expect(populatedProduct).not.toHaveProperty('wrapperPage')
      expect(mocks.find).not.toHaveBeenCalledWith(
        expect.objectContaining({ collection: 'pages' }),
      )
    }
  })

  it.each([
    { reason: 'invalid relation', relation: {}, page: null },
    { reason: 'missing relation', relation: null, page: null },
    { reason: 'unresolved relation', relation: wrapper.id, page: null },
    { reason: 'cross-site wrapper', relation: wrapper.id, page: { ...wrapper, site: 99 } },
    { reason: 'unpublished wrapper', relation: wrapper.id, page: { ...wrapper, _status: 'draft' } },
    { reason: 'no wrapper title', relation: wrapper.id, page: { ...wrapper, title: ' ' } },
    { reason: 'wrong wrapper path', relation: wrapper.id, page: { ...wrapper, pathname: '/tour/other' } },
  ])('excludes EN public tours with $reason', async ({ relation, page }) => {
    mocks.find.mockImplementation(async (options: any) => ({
      docs: options.collection === 'pages'
        ? (page ? [page] : [])
        : [{
            ...departure,
            tourProduct: { ...departure.tourProduct, wrapperPage: relation },
          }],
      hasNextPage: false,
    }))

    const snapshot = await getWingsGoScheduleSnapshot({
      locale: 'en',
      draft: false,
      now: new Date('2027-01-01T00:00:00.000Z'),
    })

    expect(snapshot?.rows).toEqual([])
    expect(snapshot?.tours).toEqual({})
  })
})

describe('US-093 market cards only use holdable departures', () => {
  const product = (id: string, market: string) => ({
    id,
    _status: 'published',
    site: 7,
    slug: id,
    title: `Tour ${id}`,
    market,
  })
  const verified = {
    commerceVerified: true,
    verifiedAt: '2026-12-20T00:00:00.000Z',
    expiresAt: '2027-03-01T00:00:00.000Z',
  }

  it('builds a card for a market with a holdable departure and none for markets without one', async () => {
    const docs = [
      // japan: verified, priced, open -> holdable
      { id: 'jp-1', departureDate: '2027-02-10T00:00:00.000Z', availabilityStatus: 'open', airline: 'Vietnam Airlines', priceFrom: 20000000, currency: 'VND', ...verified, tourProduct: product('tour-jp', 'japan') },
      // korea: open but unverified -> quote, no card
      { id: 'kr-1', departureDate: '2027-02-11T00:00:00.000Z', availabilityStatus: 'open', airline: 'Vietjet Air', priceFrom: 18000000, currency: 'VND', commerceVerified: false, tourProduct: product('tour-kr', 'korea') },
      // china: verified but sold-out -> no card
      { id: 'cn-1', departureDate: '2027-02-12T00:00:00.000Z', availabilityStatus: 'sold-out', airline: 'Air China', priceFrom: 15000000, currency: 'VND', ...verified, tourProduct: product('tour-cn', 'china') },
    ]
    mocks.find.mockImplementation(async (options: any) =>
      options.collection === 'tour-departures' ? { docs, hasNextPage: false, totalDocs: docs.length } : { docs: [] },
    )

    const snapshot = await getWingsGoScheduleSnapshot({ locale: 'vi', now: new Date('2027-01-01T00:00:00.000Z') })

    expect(snapshot?.rows).toHaveLength(3)
    expect(snapshot?.marketCards.map((card) => card.market)).toEqual(['japan'])
    expect(snapshot?.marketCards[0]).toMatchObject({ rowId: 'jp-1', tourId: 'tour-jp', departureCount: 1 })
  })

  it('returns no market cards when nothing can be held', async () => {
    const docs = [
      { id: 'kr-1', departureDate: '2027-02-11T00:00:00.000Z', availabilityStatus: 'open', airline: 'Vietjet Air', priceFrom: 18000000, currency: 'VND', commerceVerified: false, tourProduct: product('tour-kr', 'korea') },
    ]
    mocks.find.mockImplementation(async (options: any) =>
      options.collection === 'tour-departures' ? { docs, hasNextPage: false, totalDocs: docs.length } : { docs: [] },
    )

    const snapshot = await getWingsGoScheduleSnapshot({ locale: 'vi', now: new Date('2027-01-01T00:00:00.000Z') })

    expect(snapshot?.rows).toHaveLength(1)
    expect(snapshot?.marketCards).toEqual([])
  })
})

describe('US-093 slow snapshot warning (release review P3.1)', () => {
  const docs = [
    {
      id: 'jp-1',
      departureDate: '2027-02-10T00:00:00.000Z',
      availabilityStatus: 'open',
      airline: 'Vietnam Airlines',
      priceFrom: 20000000,
      currency: 'VND',
      commerceVerified: false,
      tourProduct: { id: 'tour-jp', _status: 'published', site: 7, slug: 'tour-jp', title: 'Tour JP', market: 'japan' },
    },
  ]

  it('warns with context when building the snapshot exceeds the budget', async () => {
    mocks.find.mockImplementation(async (options: any) =>
      options.collection === 'tour-departures' ? { docs, hasNextPage: false, totalDocs: 1 } : { docs: [] },
    )
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    let clock = 1_000_000
    const now = vi.spyOn(Date, 'now').mockImplementation(() => (clock += 5000))

    await getWingsGoScheduleSnapshot({ locale: 'vi', now: new Date('2027-01-01T00:00:00.000Z') })

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('[wingsGoSchedule] Slow snapshot for site wings-go'))
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('1 departures, 1 rows, 1 page(s), locale vi'))
    now.mockRestore()
    warn.mockRestore()
  })

  it('stays quiet when the snapshot is fast', async () => {
    mocks.find.mockImplementation(async (options: any) =>
      options.collection === 'tour-departures' ? { docs, hasNextPage: false, totalDocs: 1 } : { docs: [] },
    )
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await getWingsGoScheduleSnapshot({ locale: 'vi', now: new Date('2027-01-01T00:00:00.000Z') })

    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('Slow snapshot'))
    warn.mockRestore()
  })
})

describe('US-093 month chart backdrop', () => {
  const verified = { commerceVerified: true, verifiedAt: '2026-12-20T00:00:00.000Z', expiresAt: '2027-03-01T00:00:00.000Z' }
  const product = (id: string, market: string, heroMedia: unknown) => ({
    id, _status: 'published', site: 7, slug: id, title: `Tour ${id}`, market, heroMedia,
  })

  it('uses the photo of the lead market card tour', async () => {
    const docs = [
      { id: 'kr-1', departureDate: '2027-02-01T00:00:00.000Z', availabilityStatus: 'open', airline: 'Vietjet Air', priceFrom: 1, currency: 'VND', commerceVerified: false, tourProduct: product('tour-kr', 'korea', { id: 1, site: 7, url: '/media/korea.jpg', alt: 'Hàn Quốc' }) },
      { id: 'jp-1', departureDate: '2027-02-10T00:00:00.000Z', availabilityStatus: 'open', airline: 'Vietnam Airlines', priceFrom: 20000000, currency: 'VND', ...verified, tourProduct: product('tour-jp', 'japan', { id: 2, site: 7, url: '/media/japan.jpg', alt: 'Nhật Bản' }) },
    ]
    mocks.find.mockImplementation(async (options: any) =>
      options.collection === 'tour-departures' ? { docs, hasNextPage: false, totalDocs: docs.length } : { docs: [] },
    )
    const snapshot = await getWingsGoScheduleSnapshot({ locale: 'vi', now: new Date('2027-01-01T00:00:00.000Z') })
    expect(snapshot?.marketCards[0]?.tourId).toBe('tour-jp')
    expect(snapshot?.chartBackdrop).toEqual({ url: '/media/japan.jpg', alt: 'Nhật Bản' })
  })

  it('falls back to the first tour with a photo, and to null without a same-site one', async () => {
    const withPhoto = [
      { id: 'kr-1', departureDate: '2027-02-01T00:00:00.000Z', availabilityStatus: 'open', priceFrom: 1, currency: 'VND', commerceVerified: false, tourProduct: product('tour-kr', 'korea', { id: 1, site: 7, url: '/media/korea.jpg', alt: '' }) },
    ]
    mocks.find.mockImplementation(async (options: any) =>
      options.collection === 'tour-departures' ? { docs: withPhoto, hasNextPage: false, totalDocs: 1 } : { docs: [] },
    )
    let snapshot = await getWingsGoScheduleSnapshot({ locale: 'vi', now: new Date('2027-01-01T00:00:00.000Z') })
    expect(snapshot?.chartBackdrop).toEqual({ url: '/media/korea.jpg', alt: '' })

    const foreignPhoto = [{ ...withPhoto[0], tourProduct: product('tour-kr', 'korea', { id: 1, site: 99, url: '/media/other-site.jpg' }) }]
    mocks.find.mockImplementation(async (options: any) =>
      options.collection === 'tour-departures' ? { docs: foreignPhoto, hasNextPage: false, totalDocs: 1 } : { docs: [] },
    )
    snapshot = await getWingsGoScheduleSnapshot({ locale: 'vi', now: new Date('2027-01-01T00:00:00.000Z') })
    expect(snapshot?.chartBackdrop).toBeNull()
  })
})
