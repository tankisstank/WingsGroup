import { getNextBusinessMonths, toBusinessCalendarDay } from '../businessCalendar'
import {
  hasActiveCatalogFilters, parseWingsGoCatalogFilters, queryWingsGoTourCatalog,
  WINGSGO_CATALOG_MARKETS, type WingsGoCatalogCard, type WingsGoCatalogData, type WingsGoCatalogFilters,
} from '../wingsGoCatalog'
import { WINGSGO_MARKET_LABELS, getWingsGoCatalogCopy } from '../wingsGoCatalogCopy'
import { outboundMarketOptions } from '../wingsGoMarkets'
import { reviewedImage, reviewedTitle } from './channel'
import { InvalidQuery, validateKeys, type ReadContext, type ChannelContext } from './context'
import { paginate } from './paging'

export function projectCard(ctx: ChannelContext, card: WingsGoCatalogCard) {
  const publicId = 'tour-' + card.id
  const market = WINGSGO_CATALOG_MARKETS.find(value => value === card.market) || 'other'
  const marketLabel = WINGSGO_MARKET_LABELS[market].vi
  return {
    publicId,
    title: reviewedTitle(ctx, publicId, card.title, marketLabel),
    market,
    marketLabel,
    durationDays: card.duration.days,
    durationNights: card.duration.nights,
    image: reviewedImage(ctx, publicId, 'image', card.image),
    departureDate: toBusinessCalendarDay(card.nextDeparture.date),
    ...(ctx.preview ? { price: card.price } : {}),
  }
}

export function catalogFilters(ctx: ChannelContext, params: URLSearchParams) {
  const keys = ['market', 'departureMonth', 'season', 'durationMin', 'durationMax', 'sort']
  if (ctx.preview) keys.push('priceMin', 'priceMax')
  validateKeys(params, [...keys, 'limit', 'cursor'])
  const filters = parseWingsGoCatalogFilters(params, ctx.now)
  if (!ctx.preview && filters.sort === 'price') throw new InvalidQuery()
  for (const key of keys) {
    if (params.has(key) && !(key in filters)) throw new InvalidQuery()
  }
  if ((filters.durationMin ?? 0) > (filters.durationMax ?? Infinity)
    || (filters.priceMin ?? 0) > (filters.priceMax ?? Infinity)) throw new InvalidQuery()

  return filters
}

export function projectCatalog(ctx: ChannelContext, params: URLSearchParams, filters: WingsGoCatalogFilters,
  catalog: Pick<WingsGoCatalogData,'featured'|'upcoming'|'markets'>, ordered: WingsGoCatalogCard[]) {
  const page = paginate(ordered, ordered.map(card => String(card.id)), params, 'catalog:' + ctx.preview)
  const copy = getWingsGoCatalogCopy('vi')
  const initial = !hasActiveCatalogFilters(filters) && !params.has('cursor')
  return {
    ...page,
    items: page.items.map(card => projectCard(ctx, card)),
    featured: initial ? catalog.featured.map(card => projectCard(ctx, card)) : [],
    upcoming: initial ? catalog.upcoming.map(card => projectCard(ctx, card)) : [],
    options: {
      market: outboundMarketOptions(catalog.markets),
      departureMonth: getNextBusinessMonths(25, ctx.now, 'vi'),
      season: [
        { value: 'spring', label: copy.seasonSpring }, { value: 'summer', label: copy.seasonSummer },
        { value: 'autumn', label: copy.seasonAutumn }, { value: 'winter', label: copy.seasonWinter },
      ],
      sort: [
        { value: 'next-departure', label: copy.sortNextDeparture }, { value: 'title', label: copy.sortTitle },
        ...(ctx.preview ? [{ value: 'price', label: copy.sortPrice }] : []),
      ],
    },
  }
}

export async function readCatalog(ctx: ReadContext, params: URLSearchParams) {
  const filters = catalogFilters(ctx, params)
  let ordered: WingsGoCatalogCard[] = []
  const catalog = await queryWingsGoTourCatalog({
    ...ctx, filters, locale: 'vi', onSelection: cards => { ordered = cards },
  })
  return projectCatalog(ctx, params, filters, catalog, ordered)
}
