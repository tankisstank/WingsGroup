import { describe, expect, it } from 'vitest'
import { buildWingsGoCatalogCard, queryWingsGoTourCatalog, resolveWingsGoFeaturedCards } from '@/tours/wingsGoCatalog'
import { mapWingsGoCurationPreview, resolveWingsGoCurationPreview } from '@/tours/wingsGoCurationPreview'
import { getWingsGoCatalogCopy } from '@/tours/wingsGoCatalogCopy'

const now = new Date('2026-11-05T00:00:00Z')
const wrapper = { id: 90, site: 1, _status: 'published', pathname: '/tour/seoul', title: 'Seoul' }
const product = {
  id: 10,
  site: 1,
  _status: 'published',
  slug: 'seoul',
  title: 'Seoul',
  wrapperPage: wrapper,
  heroMedia: { url: '/media/seoul.jpg', site: 1 },
  editorialBadges: [{ kind: 'vip', label: { vi: 'Nhãn Việt', en: 'Premium' } }],
}
const departure = {
  id: 100,
  site: 1,
  tourProduct: 10,
  _status: 'published',
  departureDate: '2026-12-01T00:00:00Z',
  currency: 'VND',
  priceFrom: 15000000,
  originalPrice: 17000000,
  verifiedAt: '2026-11-01T00:00:00Z',
  expiresAt: '2026-11-10T00:00:00Z',
  promoLabel: 'Early bird',
}
const map = (departures = [departure], products = [product], ids = [10]) => mapWingsGoCurationPreview({
  departures, products, ids, now, siteID: 1, locale: 'en',
})

describe('WingsGo curation preview mapper', () => {
  it('matches the public DTO exactly: next departure differs from lowest verified price', () => {
    const departures = [
      { ...departure, id: 101, departureDate: '2026-11-20T00:00:00Z', priceFrom: 1, expiresAt: '2026-11-02' },
      departure,
      { ...departure, id: 102, priceFrom: 2, availabilityStatus: 'sold-out' },
      { ...departure, id: 103, site: 2, priceFrom: 3 },
    ]
    const [row] = map(departures)
    expect(row.previewCard).toEqual(buildWingsGoCatalogCard({ departures, product, wrapper, now, locale: 'en' }))
    expect(row.previewCard?.nextDeparture.date).toBe('2026-11-20T00:00:00Z')
    expect(row.priceFrom).toBe(15000000)
    expect(row.promoLabel).toBe('Early bird')
    expect(row.previewCard?.editorialBadges).toEqual([{ kind: 'vip', label: 'Premium' }])
    expect(row.warnings).toEqual([])
  })

  it('keeps unverified/expired/zero prices as contact and never synthesizes a date', () => {
    for (const change of [{ expiresAt: '2026-11-01' }, { commerceVerified: false }, { priceFrom: 0 }]) {
      const [row] = map([{ ...departure, ...change }])
      expect(row.previewCard?.price).toEqual({ kind: 'contact', label: getWingsGoCatalogCopy('en').contactPriceLabel })
      expect(row.priceFrom).toBeNull()
      expect(row.promoLabel).toBeNull()
      expect(row.warnings).toContain('Missing verified price — contact us')
    }
    const [missing] = map([])
    expect(missing.previewCard).toBeNull()
    expect(missing.nextDepartureDate).toBeUndefined()
    expect(missing.warnings).toContain('Missing future departure')
  })

  it('rejects wrong-site products/wrappers/departures/media and draft wrappers', () => {
    expect(map([departure], [{ ...product, site: 2 }])[0].previewCard).toBeNull()
    expect(map([{ ...departure, site: 2 }])[0].previewCard).toBeNull()
    expect(map([departure], [{ ...product, wrapperPage: { ...wrapper, site: 2 } }])[0].previewCard).toBeNull()
    expect(map([departure], [{ ...product, wrapperPage: { ...wrapper, _status: 'draft' } }])[0].previewCard).toBeNull()
    const [row] = map([departure], [{ ...product, heroMedia: { ...product.heroMedia, site: 2 } }])
    expect(row.previewCard?.image).toBeNull()
  })

  it('preserves invalid selections and warnings on the editing board', () => {
    const rows = map([departure], [product], [999, 10])
    expect(rows.map((row) => [row.id, row.slotNumber])).toEqual([[999, 1], [10, 2]])
    expect(rows[0].previewCard).toBeNull()
    expect(rows[1].previewCard?.id).toBe(10)
  })

  it('does not preview a public English link when the English wrapper is unavailable', () => {
    const rows = map([departure], [{ ...product, wrapperPage: { ...wrapper, title: '' } }])
    expect(rows[0].previewCard).toBeNull()
    expect(rows[0].warnings).toContain('Not eligible for the public catalog')
  })

  it.each([{ ids: [10, 20, 30, 40, 50, 60] }, { ids: [40] }, { ids: [] }])('matches public eligibility, promotion and fallback for $ids', async ({ ids }) => {
    const inventoryIDs = [70, 60, 50, 40, 30, 20, 10]
    const products = inventoryIDs.map((id) => ({
      ...product,
      id,
      slug: `tour-${id}`,
      title: `Tour ${id}`,
      wrapperPage: { ...wrapper, id: id + 100, pathname: `/tour/tour-${id}` },
    }))
    const departures = inventoryIDs.map((id) => ({
      ...departure,
      id: id + 200,
      tourProduct: id,
      departureDate: id === 10 ? '2026-01-01' : `2026-12-0${id / 10}T00:00:00Z`,
    }))
    const input = { products, departures, ids, now, siteID: 1, locale: 'en' as const }
    const rows = resolveWingsGoCurationPreview(input)
    const payload = {
      find: async ({ collection }: { collection: string }) => ({ docs:
        collection === 'pages' ? products.map((item) => item.wrapperPage) :
          collection === 'tour-products' ? products : collection === 'tour-departures' ? departures : [],
      }),
    } as unknown as Parameters<typeof queryWingsGoTourCatalog>[0]['payload']
    const catalog = await queryWingsGoTourCatalog({
      payload, now, locale: 'en', site: { code: 'wings-go', id: 1 },
      page: { id: 1000, site: 1, wingsGoTourCatalog: { enabled: true, featuredTours: ids } },
    })
    expect(rows.map((row) => row.previewCard)).toEqual(catalog.featured)
    expect(rows).toHaveLength(6)
    expect(rows.map((row) => row.slotNumber)).toEqual([1, 2, 3, 4, 5, 6])
    if (ids.length === 6) {
      expect(catalog.hero.map((card) => card.id)).toEqual([20, 30, 40])
      expect(rows.slice(3).map((row) => row.id)).toEqual([50, 60, 70])
      expect(mapWingsGoCurationPreview(input)[0].warnings).toContain('Missing future departure')
    }
  })

  it('deduplicates configured IDs and fills only from eligible inventory', () => {
    const card = map()[0].previewCard!
    expect(resolveWingsGoFeaturedCards([card, card], ['10', 10, 999])).toEqual([card])
  })
})
