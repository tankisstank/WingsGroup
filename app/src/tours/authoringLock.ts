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
  overrideAccess,
  req,
}) => {
  if (!['create', 'update', 'delete', 'restoreVersion'].includes(operation) || !isPostgres(req)) {
    return args
  }
  const input = args as typeof args & {
    id?: number | string
    duplicateFromID?: number | string
    data?: Record<string, unknown>
    where?: Where
    disableTransaction?: boolean
  }
  const accessOperation = (operation === 'restoreVersion' ? 'update' : operation) as
    'create' | 'update' | 'delete'
  const access = overrideAccess === true ? true : await collection.access[accessOperation]({
    id: operation === 'restoreVersion' ? undefined : input.id as number | undefined,
    data: input.data,
    req,
  })
  if (!access) throw new APIError('Not authorized for this tour authoring operation.', 403)
  const allowedSites = overrideAccess === true || req.user?.role === 'super-admin'
    ? null
    : (req.user?.sites || []).map(relationID).filter((site): site is string => site !== null)
  const requestedSite = relationID(input.data?.site)
  if (allowedSites && (!allowedSites.length || (requestedSite && !allowedSites.includes(requestedSite)))) {
    throw new APIError('Not authorized for the selected authoring site.', 403)
  }
  await transactionSession(req)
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
      where: allowedSites
        ? { and: [{ id: { equals: input.id } }, { 'version.site': { in: allowedSites } }] }
        : { id: { equals: input.id } },
    })
    const version = versions.docs[0]
    if (!version && allowedSites) {
      throw new APIError('Not authorized to restore this tour authoring version.', 403)
    }
    documentID = relationID(version?.parent) || undefined
    const restoredSite = relationID(version?.version?.site)
    if (restoredSite) restoredSites.push(restoredSite)
  }
  const discoverSites = async (where = input.where, requireBothStates = false) => {
    const sites = new Set(restoredSites)
    let documentIDs = new Set<string>()
    const documents: Array<{ id: number | string; site?: unknown }> = []
    const stateIDs: Set<string>[] = []
    if (requestedSite) sites.add(requestedSite)
    if (operation === 'create' && !requestedSite && req.user?.sites?.length === 1) {
      const fallbackSite = relationID(req.user.sites[0])
      if (fallbackSite) sites.add(fallbackSite)
    }
    if (documentID || where) {
      const predicate = documentID ? { id: { equals: documentID } } : where!
      const constraints: Where[] = [predicate]
      if (access !== true) constraints.push(access)
      if (allowedSites) constraints.push({ site: { in: allowedSites } })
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
          where: constraints.length === 1 ? predicate : { and: constraints },
        })
        stateIDs.push(new Set(result.docs.map((document) => String(document.id))))
        for (const document of result.docs) {
          documents.push(document)
          documentIDs.add(String(document.id))
        }
      }
      // A scoped-out draft must not masquerade as an unchanged published document.
      if (allowedSites && requireBothStates) {
        documentIDs = new Set([...documentIDs].filter((id) => stateIDs.every((ids) => ids.has(id))))
      }
      for (const document of documents) {
        if (!documentIDs.has(String(document.id))) continue
        const siteID = relationID(document.site)
        if (siteID) sites.add(siteID)
      }
    }
    return { sites, documentIDs }
  }
  const isBulk = !documentID && Boolean(input.where)
  let initial = await discoverSites(input.where, !isBulk)
  if (allowedSites && isBulk) {
    // Check counterpart ownership by ID; mutable bulk predicates can differ between states.
    initial = await discoverSites({ id: { in: [...initial.documentIDs] } }, true)
  }
  if (documentID && !initial.documentIDs.has(String(documentID))) {
    throw new APIError('Not authorized for this tour authoring document.', 403)
  }
  const lockedSites = initial.sites
  for (const siteID of [...lockedSites].sort()) {
    await lockAuthoringTransaction(req, authoringLockKey(siteID))
  }
  // Payload must read its merge snapshot only after the tenant lock is acquired.
  const pinnedWhere: Where = { id: { in: [...initial.documentIDs] } }
  const current = await discoverSites(isBulk ? pinnedWhere : input.where, true)
  if ([...current.sites].some((siteID) => !lockedSites.has(siteID)) ||
      [...initial.documentIDs].some((id) => !current.documentIDs.has(id))) {
    throw new APIError('Tour authoring scope changed while waiting; reload and retry.', 409)
  }
  // Freeze bulk membership before Payload re-runs the original predicate and access checks.
  return isBulk ? { ...args, where: { and: [input.where!, pinnedWhere] } } : args
}
