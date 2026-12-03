import { toBusinessCalendarDay } from '../businessCalendar'
import { isOutboundMarket } from '../wingsGoMarkets'
import { formatDepartureCityName } from '../wingsGoDisplay'
import { getWingsGoScheduleCopy } from '../wingsGoScheduleCopy'
import {
  buildScheduleMonths, buildSearchText, countScheduleFacets, filterScheduleRows,
  getScheduleMarketLabel, groupScheduleRowsByTour, parseScheduleFilters,
  type ScheduleAvailability, type WingsGoScheduleRow, type WingsGoScheduleTour,
} from '../wingsGoScheduleModel'
import { reviewedText } from './channel'
import { InvalidQuery, validateKeys, type ChannelContext } from './context'
import { paginate } from './paging'

const copy = getWingsGoScheduleCopy('vi')
const labels: Record<ScheduleAvailability, string> = {
  open: copy.statusOpen, limited: copy.statusLimited, 'sold-out': copy.statusSoldOut, quote: copy.statusQuote,
}
export function prepareScheduleRow(ctx: ChannelContext, row: WingsGoScheduleRow, tour: WingsGoScheduleTour) {
  if (row.airline?.key.startsWith('raw:') && !reviewedText(ctx, 'tour-' + tour.id, 'airline', row.airline.label)) {
    row.airline = null
  }
  const cities = row.departureCityCode?.split(' / ') || []
  row.departureCityCode = cities.length && cities.every(code => /^(HAN|DAD|SGN|HPH)$/.test(code))
    ? cities.map(code => formatDepartureCityName(code)).join(' / ')
    : reviewedText(ctx, 'tour-' + tour.id, 'departureCity', row.departureCityCode)
  row.searchText = buildSearchText(tour.title, tour.market, row.airline?.label ?? null, getScheduleMarketLabel(tour.market, 'vi', copy))
}

export function projectDeparture(ctx: ChannelContext, row: WingsGoScheduleRow, tour: WingsGoScheduleTour) {
  return {
    id: row.id, publicId: 'tour-' + row.tourId, title: tour.title, market: tour.market,
    marketLabel: getScheduleMarketLabel(tour.market, 'vi', copy),
    departureDay: row.departureDay, returnDay: row.returnDay, departureCity: row.departureCityCode,
    airline: row.airline?.label ?? null, status: row.availability, statusLabel: labels[row.availability],
    ...(ctx.preview ? { price: row.price ? {
      kind: 'verified', value: row.price.value, currency: row.price.currency, originalPrice: row.price.original,
    } : { kind: 'contact', label: 'Liên hệ' } } : {}),
  }
}

export function parseScheduleQuery(params: URLSearchParams) {
  validateKeys(params, ['month', 'market', 'airline', 'status', 'q', 'departureDate', 'view', 'limit', 'cursor'])
  const day = params.get('departureDate')
  if (day !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(day) || toBusinessCalendarDay(day + 'T00:00:00+07:00') !== day)) throw new InvalidQuery()
  const filters = parseScheduleFilters(Object.fromEntries(params))
  if (params.has('view') && params.get('view') !== filters.view) throw new InvalidQuery()
  if (params.has('status') && !filters.status) throw new InvalidQuery()
  if (params.has('month') && !/^\d{4}-(0[1-9]|1[0-2])$/.test(filters.month || '')) throw new InvalidQuery()
  return { filters, day }
}

export function projectSchedule(ctx: ChannelContext, params: URLSearchParams, query: ReturnType<typeof parseScheduleQuery>,
  rows: WingsGoScheduleRow[], tours: Record<string,WingsGoScheduleTour>) {
  const { filters, day } = query
  const window = day ? rows.filter(row => row.departureDay === day) : rows
  const selected = filterScheduleRows(window, filters, tours)
  const counts = countScheduleFacets(window, filters, tours)
  const markets = [...new Set(Object.values(tours).map(tour => tour.market).filter(isOutboundMarket))]
  const airlines = new Map(rows.flatMap(row => row.airline ? [[row.airline.key, row.airline.label] as const] : []))
  const options = {
    month: buildScheduleMonths(rows).map(value => ({ value, label: value, count: counts.months[value] ?? 0 })),
    market: markets.sort().map(value => ({ value, label: getScheduleMarketLabel(value, 'vi', copy), count: counts.markets[value] ?? 0 })),
    airline: [...airlines].sort((a,b) => a[1].localeCompare(b[1], 'vi')).map(([value,label]) => ({ value, label, count: counts.airlines[value] ?? 0 })),
    status: Object.entries(labels).map(([value,label]) => ({ value, label, count: counts.statuses[value as ScheduleAvailability] ?? 0 })),
    view: [{ value: 'date', label: 'Theo ngày' }, { value: 'tour', label: 'Gom theo tour' }],
  }
  const scope = 'departures:' + ctx.preview
  if (filters.view === 'tour') {
    const groups = groupScheduleRowsByTour(selected, tours)
    const page = paginate(groups, groups.map(group => group.rows.map(row => row.id).join(',')), params, scope)
    return { ...page, options, items: page.items.map(({ tour, rows }) => ({
      publicId: 'tour-' + tour.id, title: tour.title, departures: rows.map(row => projectDeparture(ctx, row, tour)),
    })) }
  }
  const page = paginate(selected, selected.map(row => row.id), params, scope)
  return { ...page, options, items: page.items.map(row => projectDeparture(ctx, row, tours[row.tourId])) }
}
