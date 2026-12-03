import config from '@payload-config'
import { getPayload } from 'payload'
import { InvalidCatalogQuery, parseCatalogQuery, readMiniAppCatalog } from '@/tours/miniAppCatalog'

export const dynamic = 'force-dynamic'

const json = (data: unknown, status: number) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } })

export async function GET(request: Request, context: { params: Promise<{ tour?: string[] }> }) {
  try {
    const { tour } = await context.params
    if (tour && tour.length !== 1) return json({ error: 'not_found' }, 404)
    const query = parseCatalogQuery(new URL(request.url).searchParams, Boolean(tour))
    const catalog = await readMiniAppCatalog(await getPayload({ config }), query, tour?.[0])
    return catalog ? json(catalog, 200) : json({ error: 'not_found' }, 404)
  } catch (error) {
    if (error instanceof InvalidCatalogQuery) return json({ error: 'invalid_query' }, 400)
    console.error('WingsGo Mini App catalog read failed', error)
    return json({ error: 'catalog_unavailable' }, 503)
  }
}

