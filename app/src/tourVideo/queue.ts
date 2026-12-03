import { sql } from '@payloadcms/db-postgres'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, PayloadRequest } from 'payload'
import { filterDepartureVariants, resolveTourDetailContent } from '@/tours/utils'
import { relationKey, videoSnapshot } from './snapshot'

type Doc = Record<string, any>

async function transaction(req: PayloadRequest) {
  const id = await req.transactionID
  const session = id && req.payload.db.sessions?.[id]
  if (!session || !session.db || !req.payload.db.packageName?.includes('db-postgres')) {
    throw new Error('E13 requires the PostgreSQL transaction that owns the tour edit.')
  }
  return session.db as Parameters<typeof req.payload.db.execute>[0]['db']
}

export async function reconcileTour(req: PayloadRequest, site: string, tour: string) {
  const db = await transaction(req)
  const execute = (statement: ReturnType<typeof sql>) => req.payload.db.execute({ db, sql: statement })
  await execute(sql`SELECT pg_advisory_xact_lock(hashtext(${'e13:' + site + ':' + tour}))`)
  const sites = await req.payload.find({
    collection: 'sites', depth: 0, limit: 1, overrideAccess: true, req,
    where: { and: [{ id: { equals: site } }, { code: { equals: 'wings-go' } }] },
  })
  if (!sites.docs.length) return
  for (const draft of [false, true]) {
    const options = { depth: 0, locale: 'vi' as const, fallbackLocale: false as const, overrideAccess: true, req, draft }
    const found = await req.payload.find({
      ...options, collection: 'tour-products', limit: 1,
      where: { and: [{ id: { equals: tour } }, { site: { equals: site } }] },
    })
    const product = found.docs[0]
    const scope = JSON.stringify([site, tour, 'vi', draft ? 'draft' : 'published'])
    if (!product || !product.title?.trim() || (!draft && product._status !== 'published')) {
      await execute(sql`UPDATE e13_video_jobs SET state='superseded', approved=false, lease_token=NULL,
        lease_until=NULL, updated_at=now() WHERE scope=${scope} AND state <> 'superseded'`)
      continue
    }
    const variants = await req.payload.find({
      ...options, collection: 'departure-variants', limit: 20, pagination: false, sort:['-createdAt','id'],
      where: { and: [{ site: { equals: site } }, { tourProduct: { equals: tour } }] },
    })
    const visible = filterDepartureVariants(variants.docs, { draft })
    const effective = resolveTourDetailContent(product, visible, draft).tour
    const desired = videoSnapshot(effective, site, draft)
    await execute(sql`UPDATE e13_video_jobs SET state='superseded', approved=false, lease_token=NULL,
      lease_until=NULL, updated_at=now() WHERE scope=${scope} AND state <> 'superseded'
      AND (identity <> ${desired.identity} OR digest <> ${desired.digest})`)
    await execute(sql`INSERT INTO e13_video_jobs(scope,identity,digest,snapshot)
      VALUES (${scope},${desired.identity},${desired.digest},${JSON.stringify(desired.snapshot)}::jsonb)
      ON CONFLICT (scope) WHERE state <> 'superseded' DO NOTHING`)
  }
}

const active = () => process.env.E13_VIDEO_ENABLED === '1'

async function reconcileDocs(req: PayloadRequest, variant: boolean, docs: Doc[]) {
  if (!active()) return
  const keys = new Set<string>()
  for (const doc of docs) {
    const site = relationKey(doc?.site)
    const tour = relationKey(variant ? doc?.tourProduct : doc?.id)
    if (site && tour) keys.add(JSON.stringify([site, tour]))
  }
  for (const key of [...keys].sort()) {
    const [site, tour] = JSON.parse(key)
    await reconcileTour(req, site, tour)
  }
}

function sourceKey(doc: Doc, variant: boolean) {
  return JSON.stringify(variant
    ? [relationKey(doc.site), relationKey(doc.tourProduct), doc.status, doc.displayPriority,
      doc.itineraryDayOverrides, doc._status]
    : [relationKey(doc.site), doc._status, videoSnapshot(doc, relationKey(doc.site), false).digest])
}

export const syncVideoAfterChange: CollectionAfterChangeHook = async ({ collection, doc, previousDoc, req }) => {
  const variant = collection.slug === 'departure-variants'
  if (active() && (!previousDoc || sourceKey(doc, variant) !== sourceKey(previousDoc, variant))) {
    await reconcileDocs(req, variant, previousDoc ? [previousDoc, doc] : [doc])
  }
  return doc
}

export const syncVideoAfterDelete: CollectionAfterDeleteHook = async ({ collection, doc, req }) => {
  await reconcileDocs(req, collection.slug === 'departure-variants', [doc])
  return doc
}
