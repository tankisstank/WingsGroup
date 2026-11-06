import { sql } from '@payloadcms/db-postgres'
import { APIError, type CollectionBeforeOperationHook, type PayloadRequest, type Where } from 'payload'

const relationID = (value: unknown): string | null => {
  if (typeof value === 'string' && value.trim()) return value
  if (typeof value === 'number' && Number.isInteger(value)) return String(value)
  if (value && typeof value === 'object' && 'id' in value) return relationID(value.id)
  return null
}

export const authoringLockKey = (siteID: string) => `tour-authoring:site:${siteID}`
export const authoringLockTimeoutMS = 5000

const isPostgres = (req: PayloadRequest) =>
  String(req.payload.db.packageName || '').includes('db-postgres')

const transactionSession = async (req: PayloadRequest) => {
  const transactionID = await req.transactionID
  const session = transactionID ? req.payload.db.sessions?.[transactionID] : undefined
  if (!session?.db || typeof req.payload.db.execute !== 'function') {
    throw new APIError('Tour authoring write requires an active PostgreSQL transaction.', 503)
  }
  return session
}

export const lockAuthoringTransaction = async (req: PayloadRequest, key: string) => {
  const session = await transactionSession(req)
  const db = session.db as Parameters<typeof req.payload.db.execute>[0]['db']
  try {
    await req.payload.db.execute({
      db,
      sql: sql`SELECT set_config('lock_timeout', ${`${authoringLockTimeoutMS}ms`}, true)`,
    })
    await req.payload.db.execute({ db, sql: sql`SELECT pg_advisory_xact_lock(hashtext(${key}))` })
  } catch {
    throw new APIError('Tour authoring lock timed out or is unavailable; retry.', 503)
  }
}

export const lockTourAuthoringOperation: CollectionBeforeOperationHook = async ({
  args,
  collection,
  operation,
  req,
}) => {
  if (!['create', 'update', 'delete', 'restoreVersion'].includes(operation) || !isPostgres(req)) {
    return args
  }
  await transactionSession(req)
  const input = args as typeof args & {
    id?: number | string
    duplicateFromID?: number | string
    data?: Record<string, unknown>
    where?: Where
    disableTransaction?: boolean
  }
  if (input.disableTransaction) {
    throw new APIError('Tour authoring writes cannot disable PostgreSQL transactions.', 503)
  }
  let documentID = input.id || input.duplicateFromID
  const restoredSites: string[] = []
  if (operation === 'restoreVersion' && input.id) {
    const versions = await req.payload.db.findVersions({
      collection: collection.slug,
      limit: 1,
      pagination: false,
      req,
      where: { id: { equals: input.id } },
    })
    const version = versions.docs[0]
    documentID = relationID(version?.parent) || undefined
    const restoredSite = relationID(version?.version?.site)
    if (restoredSite) restoredSites.push(restoredSite)
  }
  const discoverSites = async (where = input.where) => {
    const sites = new Set(restoredSites)
    const documentIDs = new Set<string>()
    const requestedSite = relationID(input.data?.site)
    if (requestedSite) sites.add(requestedSite)
    if (operation === 'create' && !requestedSite && req.user?.sites?.length === 1) {
      const fallbackSite = relationID(req.user.sites[0])
      if (fallbackSite) sites.add(fallbackSite)
    }
    if (documentID || where) {
      for (const draft of [false, true]) {
        const result = await req.payload.find({
          collection: collection.slug,
          depth: 0,
          draft,
          limit: 0,
          pagination: false,
          select: { id: true, site: true },
          overrideAccess: true,
          req,
          where: documentID ? { id: { equals: documentID } } : where,
        })
        for (const document of result.docs) {
          const siteID = relationID('site' in document ? document.site : null)
          if (siteID) sites.add(siteID)
          documentIDs.add(String(document.id))
        }
      }
    }
    return { sites, documentIDs }
  }
  const initial = await discoverSites()
  const lockedSites = initial.sites
  for (const siteID of [...lockedSites].sort()) {
    await lockAuthoringTransaction(req, authoringLockKey(siteID))
  }
  // Payload must read its merge snapshot only after the tenant lock is acquired.
  const pinnedWhere: Where = { id: { in: [...initial.documentIDs] } }
  const isBulk = !documentID && Boolean(input.where)
  const current = await discoverSites(isBulk ? pinnedWhere : input.where)
  if ([...current.sites].some((siteID) => !lockedSites.has(siteID))) {
    throw new APIError('Tour authoring scope changed while waiting; reload and retry.', 409)
  }
  // Freeze bulk membership before Payload re-runs the original predicate and access checks.
  return isBulk ? { ...args, where: { and: [input.where!, pinnedWhere] } } : args
}
