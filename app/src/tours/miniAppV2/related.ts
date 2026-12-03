import type { Where } from 'payload'
import { selectRelatedTourCards } from '../queries'
import { WINGSGO_MARKET_LABELS } from '../wingsGoCatalogCopy'
import { reviewedTitle } from './channel'
import type { ReadContext } from './context'

export async function eligibleRelated(ctx: ReadContext, source: Record<string, any>) {
  const scope: Where[] = [{ site: { equals: ctx.site.id } }, { _status: { equals: 'published' } }]
  const read = { depth: 0, draft: false, fallbackLocale: false, locale: 'vi', pagination: false, overrideAccess: true } as const
  const ids: number[] = (source.relatedTours || []).map((item: number | {id:number}) => typeof item === 'number' ? item : item?.id).filter(Number.isSafeInteger)
  const { docs } = await ctx.payload.find({
    ...read, collection: 'tour-products', limit: ids.length || 100,
    select: { title: true, slug: true, market: true, wrapperPage: true, destinationTags: true, travelStyles: true, durationDays: true },
    where: { and: [...scope, { id: { not_equals: source.id } }, { wrapperPage: { exists: true } },
      ...(ids.length ? [{ id: { in: ids } }] : [])] },
  })
  if (!docs.length) return []
  const [pages, departures] = await Promise.all([
    ctx.payload.find({ ...read, collection: 'pages', limit: 0, select: { pathname: true },
      where: { and: [...scope, { id: { in: docs.map(doc => doc.wrapperPage as number) } }] } }),
    ctx.payload.find({ ...read, collection: 'tour-departures', limit: 0, select: { tourProduct: true },
      where: { and: [...scope, { tourProduct: { in: docs.map(doc => doc.id) } }, { departureDate: { greater_than: ctx.now.toISOString() } }] } }),
  ])
  const paths = new Map(pages.docs.map(page => [page.id, page.pathname]))
  const active = new Set(departures.docs.map(row => row.tourProduct))
  const candidates = docs.filter(doc => doc.title && paths.get(doc.wrapperPage as number) === '/tour/' + doc.slug && active.has(doc.id))
  const selected = selectRelatedTourCards({ candidates, configured: ids.flatMap(id => candidates.filter(doc => doc.id === id)), source, locale: 'vi' })
  return selected.flatMap(item => {
    if (!item || typeof item !== 'object') return []
    const publicId = 'tour-' + item.id
    return [{ publicId, title: reviewedTitle(ctx, publicId, item.title, WINGSGO_MARKET_LABELS[item.market]?.vi || 'WingsGo') }]
  })
}
