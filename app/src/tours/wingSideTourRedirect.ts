import { sql } from '@payloadcms/db-postgres'
import type { PayloadRequest, Where } from 'payload'

import { normalizeRelationID } from '@/access/roles'
import { AuthoringError } from './authoring'
import { authoringLockTimeoutMS } from './authoringLock'
import { isCanonicalTourPath } from './publicTourRoutePath'
import { readWingSideRedirectOwner, recordWingSideRedirectOwner, wingSideOwnerWhere } from './wingSideTourOwnership'

type RedirectInput = {
  siteID: number
  tourID: number
  pageID: number
  from: string | null
  to: string
}

const conflict = (): never => {
  throw new AuthoringError(
    'Đường dẫn hoặc lịch sử redirect có xung đột; không xác định được chủ sở hữu duy nhất.',
    409,
    'redirect_conflict',
  )
}

/** Caller owns the site lock, publication authorization, commit and cache invalidation. */
export async function prepareWingSideTourRedirect(req: PayloadRequest, input: RedirectInput) {
  const { siteID, tourID, pageID, from, to } = input
  if (![siteID, tourID, pageID].every((id) => Number.isSafeInteger(id) && id > 0) ||
      !isCanonicalTourPath(to) || (from !== null && !isCanonicalTourPath(from))) {
    throw new AuthoringError('Đường dẫn tour không hợp lệ.', 422, 'invalid_path')
  }
  const payload = req.payload
  const transactionID = await req.transactionID
  const session = transactionID ? payload.db.sessions?.[transactionID] : undefined
  if (!String(payload.db.packageName).includes('db-postgres') || !session?.db) {
    throw new AuthoringError('Redirect requires an active PostgreSQL transaction.', 503, 'transaction_unavailable')
  }
  const db = session.db as Parameters<typeof payload.db.execute>[0]['db']
  const transaction = await payload.db.execute({
    db,
    sql: sql`SELECT current_setting('transaction_isolation') AS isolation,
      set_config('lock_timeout', ${`${authoringLockTimeoutMS}ms`}, true)`,
  })
  const isolation = transaction.rows?.[0] as { isolation?: unknown } | undefined
  if (isolation?.isolation !== 'read committed') {
    throw new AuthoringError('Redirect protection requires a fresh read-committed snapshot.', 503, 'transaction_unavailable')
  }
  // Unlike a new advisory key, this also serializes existing redirect writers.
  await payload.db.execute({ db, sql: sql`LOCK TABLE "redirects" IN SHARE ROW EXCLUSIVE MODE` })

  const count = async (collection: 'pages' | 'tour-products' | 'redirects', where: Where, versions = false) => {
    const options = { collection, where, req, overrideAccess: true }
    const result = versions ? await payload.countVersions(options) : await payload.count(options)
    if (!Number.isSafeInteger(result.totalDocs) || result.totalDocs < 0) conflict()
    return result.totalDocs
  }
  const site = await payload.count({
    collection: 'sites',
    overrideAccess: false,
    req,
    where: { and: [{ id: { equals: siteID } }, { code: { equals: 'wing-side' } }] },
  })
  if (site.totalDocs !== 1) {
    throw new AuthoringError('Thao tác chỉ dành cho site WingSide được phép truy cập.', 403, 'forbidden')
  }

  // Privileged cross-site checks return counts only, never identities or private URLs.
  const assertOwned = async (
    collection: 'pages' | 'tour-products',
    field: 'pathname' | 'slug' | 'wrapperPage',
    value: string | number,
    requirePublishedHistory = false,
  ) => {
    const ownerID = collection === 'pages' ? pageID : tourID
    for (const versions of [false, true]) {
      const prefix = versions ? 'version.' : ''
      const where: Where = { [`${prefix}${field}`]: { equals: value } }
      const ownerWhere = wingSideOwnerWhere(collection, versions, ownerID, siteID, pageID)
      const total = await count(collection, where, versions)
      const owned = await count(collection, { and: [where, ...ownerWhere] }, versions)
      if (total !== owned) conflict()
      if (versions && requirePublishedHistory && !await count(collection, {
        and: [where, ...ownerWhere, { 'version._status': { equals: 'published' } }],
      }, true)) conflict()
    }
  }
  const assertPath = async (path: string, historical = false) => {
    await assertOwned('pages', 'pathname', path, historical)
    await assertOwned('tour-products', 'slug', path.slice('/tour/'.length), historical)
  }
  await assertOwned('tour-products', 'wrapperPage', pageID)
  await assertPath(to)
  if (from && from !== to) await assertPath(from, true)

  const paths = [...new Set([to, ...(from ? [from] : [])])]
  if (await count('redirects', { from: { in: paths } })) conflict()

  const visited = new Set(paths)
  let frontier = paths
  let includeReference = true
  let hops = 0
  while (frontier.length) {
    const where: Where = {
      or: [
        { 'to.url': { in: frontier } },
        ...(includeReference ? [{ and: [
          { 'to.reference.relationTo': { equals: 'pages' } },
          { 'to.reference.value': { equals: pageID } },
        ] }] : []),
      ],
    }
    const total = await count('redirects', where)
    // A new reference plus three legacy inbound hops fits the public resolver's bound.
    if (total > 100 || (total && hops >= 3)) conflict()
    const incoming = await payload.find({
      collection: 'redirects',
      depth: 0,
      limit: 101,
      pagination: false,
      overrideAccess: false,
      req,
      select: { from: true, type: true, to: true },
      where,
    })
    if (incoming.docs.length !== total) conflict()
    const next: string[] = []
    for (const redirect of incoming.docs) {
      const destination = redirect.to
      const reference = destination?.reference
      const targetsPage = destination?.type === 'reference' && reference?.relationTo === 'pages' &&
        String(normalizeRelationID(reference.value)) === String(pageID)
      const targetsPath = destination?.type === 'custom' && frontier.includes(destination.url || '')
      if (redirect.type !== '301' || !isCanonicalTourPath(redirect.from) ||
          (!targetsPage && !targetsPath) || visited.has(redirect.from) || visited.size >= 100) conflict()
      if (await count('redirects', { from: { equals: redirect.from } }) !== 1) conflict()
      const recordedTour = targetsPage
        ? await readWingSideRedirectOwner(req, redirect.id, redirect.from, siteID, pageID)
        : null
      if (recordedTour !== null && recordedTour !== tourID) conflict()
      await assertPath(redirect.from, recordedTour === null)
      visited.add(redirect.from)
      next.push(redirect.from)
    }
    frontier = next
    includeReference = false
    hops += 1
  }

  if (!from || from === to) return false
  const redirect = await payload.create({
    collection: 'redirects',
    overrideAccess: true,
    req,
    context: { disableRevalidate: true },
    data: {
      from,
      type: '301',
      to: { type: 'reference', reference: { relationTo: 'pages', value: pageID } },
    },
  })
  await recordWingSideRedirectOwner(req, redirect.id, from, siteID, pageID, tourID)
  return true
}
