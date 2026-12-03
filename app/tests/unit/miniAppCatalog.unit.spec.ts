import { describe, expect, it } from 'vitest'
import { InvalidCatalogQuery, parseCatalogQuery } from '@/tours/miniAppCatalog'

describe('Mini App public catalog query', () => {
  it('accepts a Vietnamese calendar day and validates the current filter on continued pages', () => {
    const params = new URLSearchParams('destination=hue&departureDate=2028-02-29&limit=1')
    const { context } = parseCatalogQuery(params, false)
    params.set('cursor', Buffer.from(context + '|73').toString('base64url'))
    expect(parseCatalogQuery(params, false).after).toBe(73)
    params.set('destination', 'da-nang')
    expect(() => parseCatalogQuery(params, false)).toThrow(InvalidCatalogQuery)
  })
  it.each(['locale=en', 'site=wing-side', 'departureDate=2027-02-29', 'departureDate=2027-00-10',
    'destination=Hue', 'cursor=', 'limit=21', 'limit=1&limit=2'])('rejects %s', query => {
    expect(() => parseCatalogQuery(new URLSearchParams(query), false)).toThrow(InvalidCatalogQuery)
  })
  it('rejects list filters on detail links', () => {
    expect(() => parseCatalogQuery(new URLSearchParams('destination=hue'), true)).toThrow(InvalidCatalogQuery)
  })
})

