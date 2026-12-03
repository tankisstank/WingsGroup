import { timingSafeEqual } from 'node:crypto'
import type { Payload } from 'payload'
import type { WingsGoCatalogPage } from '../wingsGoCatalog'

export class InvalidQuery extends Error {}

export function validateKeys(params: URLSearchParams, allowed: readonly string[]) {
  for (const key of params.keys()) {
    if (!allowed.includes(key) || params.getAll(key).length !== 1) throw new InvalidQuery()
  }
}

export interface ReadContext {
  payload: Payload
  site: { id: number; code: 'wings-go' }
  page: WingsGoCatalogPage
  preview: boolean
  now: Date
}

export type ChannelContext = Pick<ReadContext, 'now' | 'preview'>

export function isInternalPreview(request: Request): boolean {
  const authorization = request.headers.get('authorization')
  if (!authorization) return false
  const token = process.env.MINI_APP_PREVIEW_TOKEN
  if (!token || token.length < 32) throw new InvalidPreviewCredential()
  const expected = Buffer.from('Bearer ' + token)
  const supplied = Buffer.from(authorization)
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    throw new InvalidPreviewCredential()
  }
  return true
}

export class InvalidPreviewCredential extends Error {}

export async function readContext(payload: Payload, preview: boolean): Promise<ReadContext | null> {
  const published = {
    depth: 0, draft: false, locale: 'vi', fallbackLocale: false,
    limit: 1, pagination: false, overrideAccess: true,
  } as const
  const sites = await payload.find({
    ...published,
    collection: 'sites',
    select: { code: true },
    where: { and: [{ code: { equals: 'wings-go' } }, { isActive: { equals: true } }] },
  })
  const site = sites.docs[0]
  if (site?.code !== 'wings-go') return null
  const pages = await payload.find({
    ...published,
    collection: 'pages',
    select: { site: true, pathname: true, wingsGoTourCatalog: true },
    where: {
      and: [
        { site: { equals: site.id } },
        { _status: { equals: 'published' } },
        { pathname: { equals: '/tour' } },
      ],
    },
  })
  const page = pages.docs[0]
  if (!page?.wingsGoTourCatalog?.enabled) return null
  return { payload, site: { id: site.id, code: 'wings-go' }, page, preview, now: new Date() }
}
