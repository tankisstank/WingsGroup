import type { Payload, Where } from 'payload'
import { tourDestinationOptions } from './taxonomy'
import { toBusinessCalendarDay } from './businessCalendar'
import { EDITORIAL_BADGE_KINDS } from './editorialBadges'
import { isEligibleWingsGoCatalogProduct } from './wingsGoCatalog'

export class InvalidCatalogQuery extends Error {}

const maxProductId = 2147483647 // Payload's PostgreSQL serial primary key.

const markets = {
  korea: 'Hàn Quốc', japan: 'Nhật Bản', china: 'Trung Quốc', vietnam: 'Việt Nam',
  thailand: 'Thái Lan', cambodia: 'Campuchia', laos: 'Lào', myanmar: 'Myanmar',
  indochina: 'Đông Dương', other: 'Hành trình WingsGo',
}
const readOptions = {
  depth: 0, draft: false, fallbackLocale: false, locale: 'vi', overrideAccess: true,
} as const

export function parseCatalogQuery(params: URLSearchParams, detail: boolean) {
  const allowed = detail ? [] : ['destination', 'departureDate', 'cursor', 'limit']
  for (const key of params.keys()) {
    if (!allowed.includes(key) || params.getAll(key).length !== 1) throw new InvalidCatalogQuery()
  }
  const destination = params.get('destination') || ''
  if (destination && !tourDestinationOptions.some(option => option.value === destination)) throw new InvalidCatalogQuery()
  const day = params.get('departureDate') || ''
  if (day && (!/^\d{4}-\d{2}-\d{2}$/.test(day) || toBusinessCalendarDay(day + 'T00:00:00Z') !== day)) throw new InvalidCatalogQuery()
  const rawLimit = params.get('limit') ?? '6'
  if (!/^(?:[1-9]|1\d|20)$/.test(rawLimit)) throw new InvalidCatalogQuery()
  const limit = Number(rawLimit)
  const context = [destination, day, limit].join('|')
  let after = 0
  if (params.has('cursor')) {
    const cursor = params.get('cursor')!
    const decoded = Buffer.from(cursor.slice(0, 256), 'base64url').toString()
    after = Number(decoded.split('|').at(-1))
    const canonical = Buffer.from(context + '|' + after).toString('base64url')
    if (cursor !== canonical || !Number.isInteger(after) || after < 1 || after > maxProductId) throw new InvalidCatalogQuery()
  }
  return { destination, day, limit, after, context }
}

export async function readMiniAppCatalog(payload: Payload, query: ReturnType<typeof parseCatalogQuery>, publicId?: string) {
  const empty = publicId ? null : { items: [], nextCursor: null }
  const numericID = publicId ? Number(publicId.slice(5)) : 0
  if (publicId && (!/^tour-[1-9]\d*$/.test(publicId) || numericID > maxProductId)) return null
  const sites = await payload.find({ ...readOptions, collection: 'sites', limit: 1, select: { code: true },
    where: { and: [{ code: { equals: 'wings-go' } }, { isActive: { equals: true } }] },
  })
  const site = sites.docs[0]
  if (!site) return empty
  const scope: Where[] = [{ site: { equals: site.id } }, { _status: { equals: 'published' } }]
  const catalog = await payload.find({ ...readOptions, collection: 'pages', limit: 1,
    where: { and: [...scope, { pathname: { equals: '/tour' } }] }, select: { wingsGoTourCatalog: { enabled: true } },
  })
  if (!catalog.docs[0]?.wingsGoTourCatalog?.enabled) return empty
  const now = new Date()
  let after = query.after
  const items = []
  let lastId = after
  while (true) {
    const conditions = [...scope, { id: publicId ? { equals: numericID } : { greater_than: after } }]
    if (query.destination) conditions.push({ destinationTags: { in: [query.destination] } })
    const products = await payload.find({ ...readOptions, collection: 'tour-products', sort: 'id', limit: 50,
      where: { and: conditions }, select: { site: true, _status: true, wrapperPage: true, slug: true,
        destinationTags: true, durationDays: true, durationNights: true, market: true, editorialBadges: { kind: true } },
    })
    if (!products.docs.length) break
    const wrapperIds = products.docs.flatMap(product => typeof product.wrapperPage === 'number' ? [product.wrapperPage] : [])
    const [wrappers, departures] = await Promise.all([
      payload.find({ ...readOptions, collection: 'pages', limit: 50, select: { site: true, _status: true, pathname: true },
        where: { and: [...scope, { id: { in: wrapperIds } }] } }),
      payload.find({ ...readOptions, collection: 'tour-departures', pagination: false, limit: 0, sort: 'departureDate',
        select: { site: true, _status: true, departureDate: true, tourProduct: true },
        where: { and: [...scope, { tourProduct: { in: products.docs.map(product => product.id) } },
          { departureDate: { greater_than: now.toISOString() } }] } }),
    ])
    for (const product of products.docs) {
      const wrapper = wrappers.docs.find(page => page.id === product.wrapperPage)
      const schedules = departures.docs.filter(schedule => schedule.tourProduct === product.id)
      if (!isEligibleWingsGoCatalogProduct({ departures: schedules, product, wrapper, now, siteCode: site.code })) continue
      const dates = schedules.map(schedule => toBusinessCalendarDay(schedule.departureDate))
        .filter((day): day is string => Boolean(day) && (!query.day || day === query.day))
      if (!dates.length) continue
      if (items.length === query.limit) {
        return { items, nextCursor: Buffer.from(query.context + '|' + lastId).toString('base64url') }
      }
      const destinations = tourDestinationOptions.filter(option => product.destinationTags?.includes(option.value))
      const label = destinations.map(option => option.label).join(' – ') || markets[product.market] || markets.other
      const card = {
        publicId: 'tour-' + product.id,
        title: label + ' · ' + product.durationDays + ' ngày ' + product.durationNights + ' đêm',
        destination: destinations[0]?.value || product.market,
        destinationTags: destinations.map(option => option.value),
        durationDays: product.durationDays, durationNights: product.durationNights,
        departureDates: [...new Set(dates)].sort(),
        badges: EDITORIAL_BADGE_KINDS.filter(kind => product.editorialBadges?.some(badge => badge.kind === kind)),
        image: null,
      }
      if (publicId) return { ...card, itinerary: [], included: [], excluded: [], conditions: '', share: null }
      items.push(card)
      lastId = product.id
    }
    if (publicId || !products.hasNextPage) break
    after = products.docs[products.docs.length - 1].id
  }
  return publicId ? null : { items, nextCursor: null }
}

