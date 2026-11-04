import { describe, expect, it } from 'vitest'
import {
  countHomepageWorkingDays,
  defaultHomepageDeparturePolicy,
  parseHomepageDeparturePolicy,
  selectHomepageDepartures,
  type HomepageDeparturePolicy,
  type HomepageHolidayCalendar,
} from '@/tours/homepageDeparturePolicy'

const calendar = (year = 2026): HomepageHolidayCalendar => ({
  year,
  holidays: [],
  substituteHolidays: [],
  sourceUrl: 'https://example.test/synthetic-calendar',
  preparedBy: 'Synthetic QA preparer',
  confirmedBy: 'Synthetic QA reviewer',
  confirmedAt: '2026-11-01T00:00:00.000Z',
})
const policy = (): HomepageDeparturePolicy => ({
  version: 1,
  routes: [{ key: 'japan', labelVi: 'Nhật Bản', labelEn: 'Japan', minimumWorkingDays: 14, markets: ['japan'], tourProductIDs: [] }],
  calendars: [calendar()],
})
const departure = (id: number, day: string, overrides: Record<string, unknown> = {}) => ({
  id,
  departureDate: `${day}T00:00:00.000Z`,
  airline: 'Synthetic airline',
  priceFrom: 500,
  currency: 'USD',
  availabilityStatus: 'open',
  isFeatured: false,
  tourProduct: { id: 11, market: 'japan', title: 'Synthetic Japan', slug: 'synthetic-japan' },
  ...overrides,
})
const choose = (departures: ReturnType<typeof departure>[], settings = policy(), now = '2026-11-02T03:00:00Z') =>
  selectHomepageDepartures({ departures, policy: settings, now })

describe('US094 Vietnam working days', () => {
  it.each([
    ['2026-11-02', '2026-11-12', 7],
    ['2026-11-02', '2026-11-11', 6],
    ['2026-11-02', '2026-11-23', 14],
    ['2026-11-02', '2026-11-20', 13],
    ['2026-11-03', '2026-11-23', 13],
    ['2026-11-03', '2026-11-24', 14],
  ])('excludes endpoints/weekends %s -> %s', (now, target, expected) => {
    expect(countHomepageWorkingDays(now, target, [calendar()])).toBe(expected)
  })
  it('deduplicates holidays and substitute dates', () => {
    const holidays = { ...calendar(), holidays: ['2026-11-09'], substituteHolidays: ['2026-11-09', '2026-11-10'] }
    expect(countHomepageWorkingDays('2026-11-02', '2026-11-16', [holidays])).toBe(7)
    expect(countHomepageWorkingDays('2026-11-02', '2026-11-13', [holidays])).toBe(6)
  })
  it('uses Vietnam civil day across UTC midnight and recalculates next day', () => {
    expect(countHomepageWorkingDays('2026-11-02T16:59:59Z', '2026-11-23', [calendar()])).toBe(14)
    expect(countHomepageWorkingDays('2026-11-02T17:00:00Z', '2026-11-23', [calendar()])).toBe(13)
  })
  it('requires confirmed metadata and all years crossed', () => {
    expect(countHomepageWorkingDays('2026-12-29', '2027-01-05', [calendar()])).toBeNull()
    expect(countHomepageWorkingDays('2026-12-29', '2027-01-05', [calendar(), calendar(2027)])).toBe(4)
    expect(countHomepageWorkingDays('2026-11-02', '2026-11-23', [{ ...calendar(), confirmedBy: '' }])).toBeNull()
    expect(countHomepageWorkingDays('2026-11-02', '2026-11-23', [{ ...calendar(), sourceUrl: '' }])).toBeNull()
  })
  it.each(['2026-02-30', '2026-02-30T00:00:00Z', 'invalid', '2026-11-02', '2026-11-01'])('rejects invalid/past/same-day %s', (date) => {
    expect(countHomepageWorkingDays('2026-11-02', date, [calendar()])).toBeNull()
  })
})

describe('US094 selection independent of shared schedule ranking', () => {
  it('filters threshold before featured, then chooses nearest featured', () => {
    const soonFeatured = departure(1, '2026-11-20', { isFeatured: true })
    const nearLimited = departure(2, '2026-11-23', { availabilityStatus: 'limited' })
    const laterFeatured = departure(3, '2026-11-27', { isFeatured: true })
    const firstFeatured = departure(4, '2026-11-25', { isFeatured: true })
    expect(choose([soonFeatured, nearLimited, laterFeatured, firstFeatured])[0].departure).toBe(firstFeatured)
  })
  it('takes a later departure from same tour; urgency does not outrank date', () => {
    const eligible = departure(2, '2026-11-23')
    expect(choose([departure(1, '2026-11-20'), eligible, departure(3, '2026-11-24', { availabilityStatus: 'limited' })])[0].departure).toBe(eligible)
  })
  it('retains exact departure price/airline/CTA identity', () => {
    const selected = departure(5, '2026-11-25', { isFeatured: true, airline: 'Selected airline', priceFrom: 1234 })
    expect(choose([departure(4, '2026-11-23'), selected])[0].departure).toBe(selected)
  })
  it('does not weaken required public/commercial fields', () => {
    expect(choose([departure(1, '2026-11-23', { airline: null })])[0].departure).toBeNull()
  })
  it('explicit combined-route assignment supersedes market and uses one threshold', () => {
    const settings = policy()
    settings.routes.push({ key: 'combined', labelVi: 'Tuyến kết hợp', labelEn: 'Combined', minimumWorkingDays: 7, markets: [], tourProductIDs: [11] })
    const selected = departure(7, '2026-11-12')
    const result = choose([selected], settings)
    expect(result[0].departure).toBeNull()
    expect(result[1].departure).toBe(selected)
  })
  it('returns empty until calendars confirmed and after threshold/day changes', () => {
    expect(choose([departure(1, '2026-11-23')], { ...policy(), calendars: [] })[0]).toMatchObject({ departure: null, reason: 'calendar-unconfirmed' })
    expect(choose([], { ...policy(), calendars: [] })[0]).toMatchObject({ departure: null, reason: 'calendar-unconfirmed' })
    expect(choose([], policy(), '2027-01-04T00:00:00Z')[0]).toMatchObject({ departure: null, reason: 'calendar-unconfirmed' })
    expect(choose([departure(1, '2026-11-23')], policy(), '2026-11-03T00:00:00Z')[0].departure).toBeNull()
    const settings = policy()
    settings.routes[0].minimumWorkingDays = 15
    expect(choose([departure(1, '2026-11-23')], settings)[0].departure).toBeNull()
  })
  it('has deterministic same-day tie ordering independent of input order', () => {
    const one = departure(1, '2026-11-23')
    const two = departure(2, '2026-11-23')
    expect(choose([one, two])[0].departure?.id).toBe(choose([two, one])[0].departure?.id)
  })
})

describe('US094 configuration boundary', () => {
  it('accepts configured policy and pending calendar declarations', () => {
    expect(parseHomepageDeparturePolicy(policy())).toEqual(policy())
    expect(parseHomepageDeparturePolicy({ ...policy(), calendars: [{ ...calendar(), confirmedAt: '', confirmedBy: '' }] })).not.toBeNull()
    expect(parseHomepageDeparturePolicy(defaultHomepageDeparturePolicy)).not.toBeNull()
  })
  it.each([null, {}, { version: 2 }, { ...policy(), routes: [{ ...policy().routes[0], minimumWorkingDays: -1 }] }])('rejects absent/malformed values %#', (value) => {
    expect(parseHomepageDeparturePolicy(value)).toBeNull()
  })
  it('rejects duplicate assignment/key/market and impossible dates', () => {
    const settings = policy()
    expect(parseHomepageDeparturePolicy({ ...settings, routes: [...settings.routes, settings.routes[0]] })).toBeNull()
    const route = { ...settings.routes[0], key: 'other', markets: ['japan'] }
    expect(parseHomepageDeparturePolicy({ ...settings, routes: [...settings.routes, route] })).toBeNull()
    expect(parseHomepageDeparturePolicy({ ...settings, calendars: [{ ...calendar(), holidays: ['2026-02-30'] }] })).toBeNull()
    expect(parseHomepageDeparturePolicy({ ...settings, calendars: [calendar(), calendar()] })).toBeNull()
    expect(parseHomepageDeparturePolicy({ ...settings, calendars: [{ ...calendar(), holidays: ['2027-01-01'] }] })).toBeNull()
    expect(parseHomepageDeparturePolicy({ ...settings, calendars: [{ ...calendar(), substituteHolidays: ['2025-12-31'] }] })).toBeNull()
    expect(parseHomepageDeparturePolicy({ ...settings, routes: [{ ...settings.routes[0], tourProductIDs: [11] }, { ...settings.routes[0], key: 'combined', markets: [], tourProductIDs: ['11'] }] })).toBeNull()
    expect(parseHomepageDeparturePolicy({ ...settings, routes: [{ ...settings.routes[0], tourProductIDs: [11] }, { ...settings.routes[0], key: 'combined', markets: [], tourProductIDs: ['011'] }] })).toBeNull()
  })
})

describe('US094 hostile configuration boundary', () => {
  it('bounds collections, route labels and thresholds', () => {
    const settings = policy()
    expect(parseHomepageDeparturePolicy({ ...settings, routes: [{ ...settings.routes[0], minimumWorkingDays: 1000000 }] })).toBeNull()
    expect(parseHomepageDeparturePolicy({ ...settings, routes: [{ ...settings.routes[0], labelVi: 'x'.repeat(10000) }] })).toBeNull()
    expect(parseHomepageDeparturePolicy({ ...settings, routes: Array.from({ length: 1000 }, (_, index) => ({ ...settings.routes[0], key: `route-${index}`, markets: [] })) })).toBeNull()
  })
  it('requires a valid source URL and real timestamp for confirmation', () => {
    expect(parseHomepageDeparturePolicy({ ...policy(), calendars: [{ ...calendar(), sourceUrl: 'javascript:alert(1)' }] })).toBeNull()
    expect(parseHomepageDeparturePolicy({ ...policy(), calendars: [{ ...calendar(), confirmedAt: '2026-02-30T00:00:00Z' }] })).toBeNull()
  })
})

describe('US094 independent release review regressions', () => {
  it.each(['2026-11-04T16:00:00', '2026-11-01T24:00:00Z', '2026-11-01T12:60:00Z', '2026-11-01T12:00:60Z'])('rejects ambiguous or rolled confirmation timestamp %s', (confirmedAt) => {
    expect(parseHomepageDeparturePolicy({ ...policy(), calendars: [{ ...calendar(), confirmedAt }] })).toBeNull()
  })
  it.each(['11.0', '11e0', '0xB', '11abc', '-11'])('rejects noncanonical database product ID %s', (id) => {
    expect(parseHomepageDeparturePolicy({ ...policy(), routes: [{ ...policy().routes[0], tourProductIDs: [11] }, { ...policy().routes[0], key: 'combined', markets: [], tourProductIDs: [id] }] })).toBeNull()
  })
  it('accepts explicit timestamp offset consistently', () => {
    const value = { ...policy(), calendars: [{ ...calendar(), confirmedAt: '2026-11-01T07:00:00+07:00' }] }
    expect(parseHomepageDeparturePolicy(value)).not.toBeNull()
    expect(countHomepageWorkingDays('2026-11-04T12:00:00Z', '2026-11-16', value.calendars)).toBe(7)
  })
})
