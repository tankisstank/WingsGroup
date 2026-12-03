import type { Where } from 'payload'
import { toBusinessCalendarDay } from '../businessCalendar'
import { WINGSGO_CATALOG_MARKETS } from '../wingsGoCatalog'
import { getWingsGoScheduleCopy } from '../wingsGoScheduleCopy'
import { buildScheduleRow, sortScheduleRows, getScheduleMarketLabel, type WingsGoScheduleRow, type WingsGoScheduleTour } from '../wingsGoSchedule'
import { reviewedTitle } from './channel'
import type { ReadContext } from './context'
import { parseScheduleQuery, prepareScheduleRow, projectDeparture, projectSchedule } from './scheduleView'

const copy = getWingsGoScheduleCopy('vi')
const options = { draft: false, depth: 0, locale: 'vi', fallbackLocale: false, overrideAccess: true, pagination: false, limit: 0 } as const

async function loadSchedule(ctx: ReadContext, productId?: number) {
  const scope: Where[] = [{ site: { equals: ctx.site.id } }, { _status: { equals: 'published' } }]
  const today = toBusinessCalendarDay(ctx.now)!
  const data = await ctx.payload.find({
    ...options, collection: 'tour-departures',
    depth: 1,
    where: { and: [...scope,
      { departureDate: { greater_than_equal: new Date(today + 'T00:00:00+07:00').toISOString() } },
      ...(productId ? [{ tourProduct: { equals: productId } }] : []),
    ] },
    populate: { 'tour-products': { title: true, market: true, site: true, _status: true, slug: true, wrapperPage: true } },
  })
  const products = data.docs.flatMap(doc => typeof doc.tourProduct === 'object' && doc.tourProduct ? [doc.tourProduct] : [])
  const wrapperIds = [...new Set(products.map(tour => typeof tour.wrapperPage === 'number' ? tour.wrapperPage : tour.wrapperPage?.id)
    .filter((id): id is number => typeof id === 'number'))]
  const wrappers = wrapperIds.length ? (await ctx.payload.find({
    ...options, collection: 'pages', select: { pathname: true },
    where: { and: [...scope, { id: { in: wrapperIds } }] },
  })).docs : []
  const paths = new Map(wrappers.map(wrapper => [wrapper.id, wrapper.pathname]))
  const tours: Record<string, WingsGoScheduleTour> = {}
  const rows: WingsGoScheduleRow[] = []
  for (const departure of data.docs) {
    const product = departure.tourProduct
    if (!product || typeof product !== 'object' || product._status !== 'published') continue
    const site = typeof product.site === 'number' ? product.site : product.site?.id
    const wrapper = typeof product.wrapperPage === 'number' ? product.wrapperPage : product.wrapperPage?.id
    if (site !== ctx.site.id || !wrapper || paths.get(wrapper) !== '/tour/' + product.slug || !product.title?.trim()) continue
    const id = String(product.id)
    const market = WINGSGO_CATALOG_MARKETS.find(item => item === product.market) ?? 'other'
    const title = reviewedTitle(ctx, 'tour-' + id, product.title, getScheduleMarketLabel(market, 'vi', copy))
    const tour = tours[id] ??= {
      id, title, routeTitle: title, slug: product.slug, href: '', market,
      durationLabel: null, media: null, badges: [], hasHot: false,
    }
    const row = buildScheduleRow({ doc: departure, tour, now: ctx.now, copy, locale: 'vi' })
    if (!row) continue
    prepareScheduleRow(ctx, row, tour)
    rows.push(row)
  }
  return { tours, rows: sortScheduleRows(rows) }
}

export async function readTourDepartures(ctx: ReadContext, publicId: string) {
  const { rows, tours } = await loadSchedule(ctx, Number(publicId.slice(5)))
  return rows.map(row => projectDeparture(ctx, row, tours[row.tourId]))
}

export async function readDepartures(ctx: ReadContext, params: URLSearchParams) {
  const query = parseScheduleQuery(params)
  const { rows, tours } = await loadSchedule(ctx)
  return projectSchedule(ctx, params, query, rows, tours)
}
