import config from '@payload-config'
import { getPayload } from 'payload'
import { readCatalog } from '@/tours/miniAppV2/catalog'
import { readDepartures } from '@/tours/miniAppV2/schedule'
import { readDetail } from '@/tours/miniAppV2/detail'
import {
  InvalidPreviewCredential, InvalidQuery, isInternalPreview, readContext, validateKeys,
} from '@/tours/miniAppV2/context'

export const dynamic = 'force-dynamic'

export async function GET(request: Request, route: { params: Promise<{ resource: string[] }> }) {
  const headers = new Headers({ 'Cache-Control': 'private, no-store', Vary: 'Authorization' })
  const json = (body: unknown, status = 200) => Response.json(body, { status, headers })
  try {
    const preview = isInternalPreview(request)
    if (!preview) headers.set('Access-Control-Allow-Origin', '*')
    const { resource } = await route.params
    const [name, id] = resource
    const listing = resource.length === 1 && (name === 'catalog' || name === 'departures')
    const detail = resource.length === 2 && name === 'tours' && /^tour-[1-9]\d{0,9}$/.test(id)
      && Number(id.slice(5)) <= 2147483647
    if (!listing && !detail) return json({ error: 'not_found' }, 404)
    const params = new URL(request.url).searchParams
    if (detail) validateKeys(params, [])
    const ctx = await readContext(await getPayload({ config }), preview)
    if (!ctx) return json({ error: 'not_found' }, 404)
    const body = detail ? await readDetail(ctx, id) : name === 'catalog'
      ? await readCatalog(ctx, params) : await readDepartures(ctx, params)
    return body === null ? json({ error: 'not_found' }, 404) : json(body)
  } catch (error) {
    if (error instanceof InvalidPreviewCredential) return json({ error: 'unauthorized' }, 401)
    if (error instanceof InvalidQuery) return json({ error: 'invalid_query' }, 400)
    console.error('WingsGo Mini App v2 read failed', error instanceof Error ? error.name : 'unknown')
    return json({ error: 'source_unavailable' }, 503)
  }
}
