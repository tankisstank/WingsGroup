import type { Where } from 'payload'
import { filterDepartureVariants } from '../utils'
import { buildWingsGoCatalogCard } from '../wingsGoCatalog'
import { resolveTourDetailContent } from '../queries'
import { projectCard } from './catalog'
import { toBusinessCalendarDay } from '../businessCalendar'
import { WINGSGO_MARKET_LABELS } from '../wingsGoCatalogCopy'
import { eligibleRelated } from './related'
import { reviewedTitle } from './channel'
import { projectDetailContent } from './detailContent'
import type { ReadContext } from './context'
import { readTourDepartures } from './schedule'


const relationID = (value: unknown): number | string | null => {
  if (typeof value === 'number' || typeof value === 'string') return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = value.id
    if (typeof id === 'number' || typeof id === 'string') return id
  }
  return null
}


export async function readDetail(ctx: ReadContext, publicId: string) {
  if (!/^tour-[1-9]\d*$/.test(publicId)) return null
  const id = Number(publicId.slice(5))
  if (!Number.isSafeInteger(id) || id > 2147483647) return null

  const options = {
    depth: 0,
    draft: false,
    fallbackLocale: false,
    locale: 'vi',
    overrideAccess: true,
    pagination: false,
  } as const
  const scope: Where[] = [{ site: { equals: ctx.site.id } }, { _status: { equals: 'published' } }]
  const products = await ctx.payload.find({
    ...options,
    depth: 1,
    collection: 'tour-products',
    limit: 1,
    where: { and: [...scope, { id: { equals: id } }] },
  })
  const product: any = products.docs[0]
  if (!product) return null
  const wrapperId = relationID(product.wrapperPage)
  if (wrapperId === null) return null

  const [wrappers, departureSource, variantSource] = await Promise.all([
    ctx.payload.find({
      ...options,
      collection: 'pages',
      limit: 1,
      where: { and: [...scope, { id: { equals: wrapperId } }] },
    }),
    ctx.payload.find({
      ...options,
      collection: 'tour-departures',
      limit: 0,
      where: { and: [...scope, { tourProduct: { equals: id } }] },
    }),
    ctx.payload.find({
      ...options,
      collection: 'departure-variants',
      limit: 0,
      where: { and: [{ site: { equals: ctx.site.id } }, { status: { equals: 'active' } }, { tourProduct: { equals: id } }] },
    }),
  ])
  const wrapper = wrappers.docs[0]
  if (!wrapper || wrapper.pathname !== '/tour/' + product.slug) return null
  const variants = filterDepartureVariants(variantSource.docs, { draft: false })
  const resolved = resolveTourDetailContent(product, variants, false)
  const tour: Record<string, any> = resolved.tour
  const card = buildWingsGoCatalogCard({ departures: departureSource.docs, product, wrapper, now: ctx.now, locale: 'vi' })
  const visible = new Set(resolved.sectionVisibility)
  const scheduled = await readTourDepartures(ctx, publicId)
  // The website calendar includes today in Vietnam even after midnight departures have left the catalog.
  if (!card && !scheduled.some(row => row.departureDay === toBusinessCalendarDay(ctx.now))) return null
  const departures = visible.has('departures') ? scheduled : []
  const related = visible.has('related') ? await eligibleRelated(ctx, tour) : []
  const market = Object.hasOwn(WINGSGO_MARKET_LABELS, product.market) ? product.market : 'other'
  const marketLabel = WINGSGO_MARKET_LABELS[market].vi
  const header = card ? projectCard(ctx, card) : {
    publicId, title: reviewedTitle(ctx, publicId, product.title, marketLabel), market, marketLabel,
    durationDays: product.durationDays, durationNights: product.durationNights, image: null,
    departureDate: scheduled[0]?.departureDay || null, ...(ctx.preview ? { price: scheduled[0]?.price } : {}),
  }
  if (tour.heroMedia !== product.heroMedia) {
    const mediaId = relationID(tour.heroMedia)
    const scopedMedia = mediaId && await ctx.payload.find({
      ...options, collection: 'media', limit: 1,
      where: { and: [{ id: { equals: mediaId } }, { site: { equals: ctx.site.id } }] },
    })
    const mediaCard = buildWingsGoCatalogCard({ departures: departureSource.docs, now: ctx.now,
      product: { ...product, heroMedia: scopedMedia && scopedMedia.docs[0] }, wrapper, locale: 'vi' })
    header.image = mediaCard ? projectCard(ctx, mediaCard).image : null
  }

  return { ...header, ...projectDetailContent(ctx, publicId, tour, visible), departures, related,
    departureCity: departures[0]?.departureCity ?? null }
}
