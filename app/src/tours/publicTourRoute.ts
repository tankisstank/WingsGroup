import type { FlattenedField, Payload, PayloadRequest, Where } from 'payload'
import { sql } from '@payloadcms/db-postgres'
import { getWingsGoVietnameseFallbackPath } from '@/utilities/wingsGoLocalePolicy'
import { getWingsGoSourcePath } from '@/utilities/wingsGoPageRoles'
import {
  allSiteAliasToCodeMap,
  defaultSiteCode,
  type SupportedLocaleCode,
} from '@/utilities/sitePaths'
import { domainCandidates } from '@/utilities/siteDomains'
import { isPublicLocale } from '@/utilities/locales'
import { isStructuredTourDetailEnabledSiteCode } from '@/utilities/siteCapabilities'
import { PREVIEW_HANDOFF_COOKIE, verifyPreviewHandoff } from '@/utilities/previewHandoff'
import { previewCookie } from './publicTourRouteTransport'
import {
  isCanonicalTourPath,
  isSafeLocalPagePath,
  publicTourPathIdentity,
  publicPagePathIdentity,
  type PublicTourRouteDecision,
} from './publicTourRoutePath'
import { getPublicTourLegacyRoute } from './publicTourLegacyRoutes'
import { readWingSideRedirectOwner, wingSideOwnerWhere } from './wingSideTourOwnership'
import { hasRenderableLocalizedPageContent } from '@/utilities/pageRuntimeResolvable'

type Identity = {
  id: number | string
  site?: unknown
  slug?: string | null
  pathname?: string | null
  wrapperPage?: unknown
  _status?: string | null
  title?: string | null
}
type Version = { parent: unknown; version: Identity }
type SiteIdentity = Identity & {
  code: string
  defaultLocale?: string | null
  supportedLocales?: string[] | null
  primaryDomain?: string | null
  additionalDomains?: { domain?: string | null }[] | null
}

const identitySelect = {
  id: true,
  site: true,
  slug: true,
  wrapperPage: true,
  _status: true,
} as const
const pageSelect = { id: true, site: true, pathname: true, _status: true } as const
const relationID = (value: unknown): string => {
  if (value && typeof value === 'object' && 'id' in value) return String(value.id)
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}
const sameID = (left: unknown, right: unknown) => Boolean(relationID(left)) && relationID(left) === relationID(right)
const published = { _status: { equals: 'published' } }
const none: PublicTourRouteDecision = { action: 'none' }
const missing: PublicTourRouteDecision = { action: 'notFound' }

const identityProjection = (payload: Payload, collection: string, select: Record<string, unknown>) => {
  const omitGroups = (fields: FlattenedField[], selected: Record<string, unknown>) => {
    const projection: Record<string, unknown> = { ...selected }
    // Payload 3.84 hydrates arrays whenever a nested group receives select=undefined.
    for (const field of fields) {
      if ((field.type === 'group' || field.type === 'tab') && !(field.name in projection)) {
        projection[field.name] = omitGroups(field.flattenedFields || [], {})
      }
    }
    return projection
  }
  const fields = payload.collections?.[collection as keyof typeof payload.collections]?.config.flattenedFields || []
  return omitGroups(fields, select)
}

const applyReadBudget = async (payload: Payload, req: PayloadRequest) => {
  const deadline = req.context?.publicTourDeadline
  if (typeof deadline !== 'number') return
  const remaining = deadline - Date.now()
  if (remaining <= 0) throw new Error('Tour resolver deadline exceeded')
  const transactionID = await req.transactionID
  const session = transactionID ? payload.db.sessions?.[transactionID] : undefined
  if (!session?.db) throw new Error('Tour resolver transaction unavailable')
  await payload.db.execute({ db: session.db as Parameters<typeof payload.db.execute>[0]['db'], sql: sql`select set_config('statement_timeout', ${String(remaining)}, true), set_config('idle_in_transaction_session_timeout', ${String(remaining)}, true)` })
}

const reader = (payload: Payload, req: PayloadRequest, locale: SupportedLocaleCode) => {
  const find = async (
    collection: 'pages' | 'posts' | 'tour-campaigns' | 'tour-products' | 'redirects',
    where: Where,
    select: Record<string, unknown>,
    draft = false,
    limit = 3,
  ) => {
    await applyReadBudget(payload, req)
    const result = await payload.find({
      collection,
      depth: 0,
      draft,
      fallbackLocale: false,
      locale,
      overrideAccess: true,
      pagination: false,
      limit,
      select: identityProjection(payload, collection, select),
      req,
      where,
    } as never)
    return result.docs as unknown as Identity[]
  }
  const versions = async (collection: 'pages' | 'tour-products', where: Where) => {
    await applyReadBudget(payload, req)
    const result = await payload.findVersions({
      collection,
      depth: 0,
      fallbackLocale: false,
      locale,
      overrideAccess: true,
      pagination: false,
      limit: 101,
      select: { parent: true, version: identityProjection(payload, collection, collection === 'pages' ? pageSelect : identitySelect) },
      req,
      where,
    } as never)
    // A full bound is uncertainty, never evidence of uniqueness.
    if (result.docs.length >= 101) throw new Error('Tour provenance exceeds lookup bound')
    return result.docs as unknown as Version[]
  }
  return { find, versions }
}

/** Identity-only privileged reads distinguish a linked draft from a marketing Page. */
export const isStructuredTourWrapper = async ({
  payload,
  req,
  locale,
  pageID,
  siteID,
}: {
  payload: Payload
  req?: PayloadRequest
  locale: SupportedLocaleCode
  pageID: number | string
  siteID: number | string
}) => {
  const reads = reader(payload, req || ({ payload } as PayloadRequest), locale)
  const where: Where = {
    and: [{ site: { equals: siteID } }, { wrapperPage: { equals: pageID } }],
  }
  const current = await reads.find('tour-products', where, { id: true }, false, 1)
  if (current.length) return true
  const draft = await reads.find('tour-products', where, { id: true }, true, 1)
  if (draft.length) return true
  const history = await reads.versions('tour-products', {
    and: [
      { 'version.site': { equals: siteID } },
      { 'version.wrapperPage': { equals: pageID } },
    ],
  })
  return history.length > 0
}

const resolveInSnapshot = async (
  payload: Payload,
  req: PayloadRequest,
  headers: Headers,
  visited = new Set<string>(),
): Promise<PublicTourRouteDecision> => {
  const identity = publicPagePathIdentity(headers.get('x-public-path') || '')
  if (!identity) throw new Error('Invalid signed tour path')
  if (visited.has(identity.path) || visited.size >= 4) return missing
  visited.add(identity.path)
  const host = headers.get('x-site-host') || ''
  const local = ['localhost', '127.0.0.1', '::1'].includes(host)
  const localAliasHost = local || host.endsWith('.local')
  if (identity.alias && (!localAliasHost || process.env.NODE_ENV === 'production')) return missing
  await applyReadBudget(payload, req)
  const result = await payload.find({
    collection: 'sites',
    depth: 0,
    limit: 101,
    pagination: false,
    overrideAccess: true,
    req,
    select: {
      id: true, code: true, defaultLocale: true, supportedLocales: true,
      primaryDomain: true, additionalDomains: true,
    },
    where: { isActive: { equals: true } },
  })
  if (result.docs.length >= 101) throw new Error('Tenant directory exceeds lookup bound')
  const sites = result.docs as unknown as SiteIdentity[]
  const code = identity.alias ? allSiteAliasToCodeMap[identity.alias] : defaultSiteCode
  if (identity.alias && headers.get('x-site-code') !== code) return missing
  const matches = sites.filter((site) => {
    if (local && process.env.NODE_ENV !== 'production') return site.code === code
    return [site.primaryDomain, ...(site.additionalDomains || []).map((item) => item.domain)]
      .flatMap((domain) => domainCandidates(domain)).includes(host)
  })
  if (matches.length !== 1) return missing
  const site = matches[0]
  if (identity.alias && site.code !== code) return missing
  const locale = identity.locale || (site.code === 'wing-side' ? 'en' : site.defaultLocale) || 'vi'
  if (!isPublicLocale(locale) || !site.supportedLocales?.includes(locale)) return missing
  const reads = reader(payload, req, locale)
  const scope: Where = { site: { equals: site.id } }
  const sourcePath = getWingsGoSourcePath(site.code, identity.path)
  const pathWhere: Where = { pathname: { equals: sourcePath } }
  const pages = await reads.find('pages', { and: [scope, pathWhere, published] }, pageSelect)
  if (pages.length > 1) return missing
  const page = pages[0]
  req.context.publicTourPage = { siteID: site.id, pageID: page?.id, locale, pathname: sourcePath }

  const token = previewCookie(headers).slice(PREVIEW_HANDOFF_COOKIE.length + 1)
  const preview = await verifyPreviewHandoff(token)
  if (
    preview && preview.siteCode === site.code && preview.locale === locale &&
    preview.path === identity.path &&
    (identity.locale || preview.defaultLocale) === preview.locale
  ) {
    const collection = preview.collection
    if (collection === 'tour-campaigns' && identity.path.startsWith('/campaign/')) {
      const draft = preview.mode === 'draft'
      const campaigns = await reads.find(collection, {
        and: [
          scope,
          { id: { equals: preview.documentID } },
          { slug: { equals: identity.path.slice('/campaign/'.length) } },
          ...(draft ? [] : [published]),
        ],
      }, { id: true }, draft, 1)
      if (campaigns.length) return none
    }
    if (collection === 'pages' || collection === 'tour-products' || collection === 'posts') {
      const documents = await reads.find(collection, {
        and: [scope, { id: { equals: preview.documentID } }],
      }, collection === 'pages' ? pageSelect : identitySelect, preview.mode === 'draft')
      const document = documents[0]
      if (
        document &&
        (preview.mode === 'draft' || document._status === 'published') &&
        (collection === 'pages'
          ? document.pathname === sourcePath
          : `/${collection === 'posts' ? 'posts' : 'tour'}/${document.slug}` === identity.path)
      ) return none
    }
  }
  const vietnamesePath = site.code === 'wings-go' && locale === 'en'
    ? getWingsGoVietnameseFallbackPath(identity.path)
    : null
  if (vietnamesePath) {
    if (!site.supportedLocales.includes('vi')) return missing
    const vietnameseReads = reader(payload, req, 'vi')
    const postSlug = vietnamesePath.startsWith('/posts/') ? vietnamesePath.slice('/posts/'.length) : null
    const postsRoute = vietnamesePath === '/posts' || postSlug !== null
    const targets = await vietnameseReads.find(postsRoute ? 'posts' : 'pages', {
      and: [scope, published, ...(postsRoute
        ? postSlug ? [{ slug: { equals: postSlug } }] : []
        : [{ pathname: { equals: getWingsGoSourcePath(site.code, vietnamesePath) } }])],
    }, postsRoute ? { id: true, site: true, slug: true, title: true, _status: true } : { ...pageSelect, title: true }, false, vietnamesePath === '/posts' ? 1 : 3)
    if (targets.length !== 1 || !targets[0].title?.trim()) return missing
    return { action: 'temporaryRedirect', target: vietnamesePath, locale: 'vi' }
  }
  if (!publicTourPathIdentity(headers.get('x-public-path') || '')) return none
  const genericRedirect = async (): Promise<PublicTourRouteDecision> => {
    if (!page) return missing
    const sourcePages = await reads.find('pages', pathWhere, pageSelect, true)
    const productHistory = await reads.versions('tour-products', { 'version.slug': { equals: identity.path.slice('/tour/'.length) } })
    const sourceProducts = await reads.find('tour-products', { slug: { equals: identity.path.slice('/tour/'.length) } }, identitySelect, true)
    if (sourcePages.length !== 1 || !sameID(sourcePages[0].id, page.id) || productHistory.length || sourceProducts.length) return none
    const records = await reads.find('redirects', { from: { equals: identity.path } }, { id: true, to: true }) as unknown as Array<{ to?: { type?: string; url?: unknown; reference?: { relationTo?: string; value?: unknown } } }>
    if (records.length !== 1) return none
    const destination = records[0].to
    const reference = destination?.reference
    const targetWhere: Where | null = destination?.type === 'custom' && isSafeLocalPagePath(destination.url)
      ? { pathname: { equals: destination.url } }
      : reference?.relationTo === 'pages' && relationID(reference.value)
        ? { id: { equals: relationID(reference.value) } }
        : null
    if (!targetWhere) return none
    const targets = await reads.find('pages', { and: [scope, published, targetWhere] }, pageSelect)
    const target = targets[0]?.pathname
    if (targets.length !== 1 || !isSafeLocalPagePath(target) || target === identity.path) return none
    if (await isStructuredTourWrapper({ payload, req, locale, pageID: targets[0].id, siteID: site.id })) return none
    if ((await reads.find('redirects', { from: { equals: target } }, { id: true }, false, 1)).length) return none
    return { action: 'temporaryRedirect', target }
  }
  if (!isStructuredTourDetailEnabledSiteCode(site.code)) return genericRedirect()

  const candidates = await reads.find('redirects', { from: { equals: identity.path } }, {
    id: true, from: true, type: true, to: true,
  }) as unknown as Array<{ id: number; type?: string; to?: { type?: string; url?: unknown; reference?: { relationTo?: string; value?: unknown } } }>
  if (site.code === 'wing-side' && candidates.length > 1) return missing
  if (candidates.length === 1) {
    const candidate = candidates[0]
    const reference = candidate.to?.reference
    const wingSideReference = site.code === 'wing-side' && candidate.to?.type === 'reference' &&
      reference?.relationTo === 'pages' && Boolean(relationID(reference.value))
    let candidateTarget = candidate.to?.url
    if (candidate.type === '301' && wingSideReference) {
      const referencedPages = await reads.find('pages', {
        and: [scope, published, { id: { equals: relationID(reference?.value) } }],
      }, pageSelect)
      if (referencedPages.length !== 1) return missing
      candidateTarget = referencedPages[0].pathname
    }
    if (candidate.type === '301' && (candidate.to?.type === 'custom' || wingSideReference) && isCanonicalTourPath(candidateTarget) && candidateTarget !== identity.path) {
      const legacyRoute = getPublicTourLegacyRoute(identity.path)
      if (legacyRoute && candidateTarget === legacyRoute.target && site.code === 'wings-go' && legacyRoute.targetWrapperID) {
        for (const draft of [false, true]) {
          const sourcePages = await reads.find('pages', pathWhere, pageSelect, draft)
          const sourceProducts = await reads.find('tour-products', { slug: { equals: identity.path.slice('/tour/'.length) } }, identitySelect, draft)
          const sourcePageMatches = sourcePages.length === 0 || (
            sourcePages.length === 1 &&
            sameID(sourcePages[0].id, legacyRoute.sourceWrapperID) &&
            sameID(sourcePages[0].site, site.id)
          )
          if (!sourcePageMatches || sourceProducts.length) return missing
        }
        const sourceHistory = await reads.versions('pages', { 'version.pathname': { equals: identity.path } })
        const productHistory = await reads.versions('tour-products', { 'version.slug': { equals: identity.path.slice('/tour/'.length) } })
        if (sourceHistory.some((item) => !sameID(item.parent, legacyRoute.sourceWrapperID) || !sameID(item.version.site, site.id)) ||
          productHistory.some((item) => !sameID(item.parent, legacyRoute.productID) || !sameID(item.version.site, site.id))) return missing
        const targetProducts = await reads.find('tour-products', {
          and: [scope, published, { id: { equals: legacyRoute.productID } }, { slug: { equals: legacyRoute.target.slice('/tour/'.length) } }],
        }, { ...identitySelect, title: true })
        const targetProduct = targetProducts[0]
        const targetWrapperID = targetProduct?.wrapperPage
        const wrapperMatches = targetProduct &&
          (!legacyRoute.targetWrapperID || sameID(targetWrapperID, legacyRoute.targetWrapperID))
        const targetPages = wrapperMatches
          ? await reads.find('pages', { and: [scope, published, { pathname: { equals: legacyRoute.target } }] }, pageSelect)
          : []
        const targetPage = targetPages[0]
        const targetChain = await reads.find('redirects', { from: { equals: legacyRoute.target } }, { id: true }, false, 1)
        if (
          targetProducts.length === 1 &&
          targetProduct &&
          targetProduct.title?.trim() &&
          wrapperMatches &&
          targetPages.length === 1 &&
          sameID(targetPage?.id, legacyRoute.targetWrapperID) &&
          targetPage?.pathname === legacyRoute.target &&
          !targetChain.length
        ) {
          return { action: 'redirect', target: legacyRoute.target }
        }
        return missing
      }
      let target: string = candidateTarget
      const oldSlug = identity.path.slice('/tour/'.length)
      const history = await reads.versions('tour-products', { 'version.slug': { equals: oldSlug } })
      const publishedHistory = history.filter((item) => item.version._status === 'published')
      const wrapperID = relationID(reference?.value)
      if (wingSideReference) await applyReadBudget(payload, req)
      const recordedTour = wingSideReference
        ? await readWingSideRedirectOwner(req, candidate.id, identity.path, site.id, wrapperID)
        : null
      if (recordedTour === 'conflict') return missing
      const owner = recordedTour === null ? publishedHistory[0] : {
        parent: recordedTour, version: { site: site.id },
      }
      if (
        owner && sameID(owner.version.site, site.id) && relationID(owner.parent) &&
        history.every((item) => sameID(item.parent, owner.parent) && sameID(item.version.site, site.id))
      ) {
        const originalWrapperIDs = new Set(publishedHistory.map((item) => relationID(item.version.wrapperPage)).filter(Boolean))
        if (recordedTour !== null) originalWrapperIDs.add(wrapperID)
        if (site.code === 'wing-side' && (originalWrapperIDs.size !== 1 ||
          history.some((item) => (item.version._status !== 'draft' || item.version.wrapperPage != null) &&
            !originalWrapperIDs.has(relationID(item.version.wrapperPage))) ||
          (wingSideReference && !originalWrapperIDs.has(relationID(reference?.value))))) return missing
        const oldPages = await reads.find('pages', pathWhere, pageSelect, true)
        const oldPageHistory = await reads.versions('pages', { 'version.pathname': { equals: identity.path } })
        const oldProducts = await reads.find('tour-products', { slug: { equals: oldSlug } }, identitySelect, true)
        const publishedLinks = originalWrapperIDs.size
          ? await reads.find('tour-products', { wrapperPage: { in: [...originalWrapperIDs] } }, identitySelect)
          : []
        const currentLinks = originalWrapperIDs.size
          ? await reads.find('tour-products', { wrapperPage: { in: [...originalWrapperIDs] } }, identitySelect, true)
          : []
        const originalPublishedWrapper = oldPageHistory.some((item) =>
          item.version._status === 'published' && sameID(item.version.site, site.id) && originalWrapperIDs.has(relationID(item.parent)),
        )
        const unambiguous = oldPages.length < 3 && oldProducts.length < 3 && currentLinks.length < 3 && publishedLinks.length < 3 &&
          (originalPublishedWrapper || recordedTour !== null) &&
          oldPages.every((item) => sameID(item.site, site.id) && originalWrapperIDs.has(relationID(item.id))) &&
          oldPageHistory.every((item) => sameID(item.version.site, site.id) && originalWrapperIDs.has(relationID(item.parent))) &&
          oldProducts.every((item) => sameID(item.id, owner.parent) && sameID(item.site, site.id)) &&
          [...publishedLinks, ...currentLinks].every((item) => sameID(item.id, owner.parent) && sameID(item.site, site.id))
        if (unambiguous) {
          const next = await reads.find('redirects', { from: { equals: target } }, { id: true }, false, 1)
          if (next.length) {
            const continuationHeaders = new Headers(headers)
            continuationHeaders.delete('cookie')
            continuationHeaders.set('x-public-path', `${identity.prefix}${target}`)
            const continuation = await resolveInSnapshot(payload, req, continuationHeaders, visited)
            if (continuation.action !== 'redirect') return missing
            target = continuation.target
          }
          const targets = await reads.find('tour-products', {
            and: [scope, published, { slug: { equals: target.slice('/tour/'.length) } }],
          }, { ...identitySelect, title: true })
          const product = targets[0]
          if (targets.length === 1 && product && sameID(product.id, owner.parent) && product.title?.trim()) {
            const targetPages = await reads.find('pages', {
              and: [scope, published, { pathname: { equals: target } }],
            }, pageSelect)
            const chain = await reads.find('redirects', { from: { equals: target } }, { id: true }, false, 1)
            if (targetPages.length === 1 && sameID(product.wrapperPage, targetPages[0].id) && !chain.length) {
              if (site.code === 'wing-side') {
                if (!originalWrapperIDs.has(relationID(targetPages[0].id))) return missing
                // Global collision checks expose counts, not another tenant's identities.
                const checks = [
                  ['pages', 'pathname', identity.path, targetPages[0].id],
                  ['pages', 'pathname', target, targetPages[0].id],
                  ['tour-products', 'slug', oldSlug, product.id],
                  ['tour-products', 'slug', target.slice('/tour/'.length), product.id],
                  ['tour-products', 'wrapperPage', targetPages[0].id, product.id],
                ] as const
                for (const [collection, field, value, expectedID] of checks) {
                  for (const versions of [false, true]) {
                    const prefix = versions ? 'version.' : ''
                    const where: Where = { [`${prefix}${field}`]: { equals: value } }
                    const ownerWhere: Where = { and: [
                      where,
                      ...wingSideOwnerWhere(collection, versions, expectedID, site.id, targetPages[0].id),
                    ] }
                    const count = async (predicate: Where) => {
                      await applyReadBudget(payload, req)
                      const options = { collection, req, overrideAccess: true, where: predicate }
                      const result = await (versions ? payload.countVersions(options) : payload.count(options))
                      if (!Number.isSafeInteger(result.totalDocs) || result.totalDocs < 0) {
                        throw new Error('Tour provenance count unavailable')
                      }
                      return result.totalDocs
                    }
                    if (await count(where) !== await count(ownerWhere)) return missing
                  }
                }
              }
              return { action: 'redirect', target }
            }
          }
        }
      }
    }
  }

  if (site.code === 'wing-side' && candidates.some((candidate) => candidate.type === '301')) return missing
  if (!page) return missing
  const structured = await isStructuredTourWrapper({ payload, req, locale, pageID: page.id, siteID: site.id })
  if (!structured) return genericRedirect()
  const products = await reads.find('tour-products', {
    and: [scope, published, { wrapperPage: { equals: page.id } }, { slug: { equals: identity.path.slice('/tour/'.length) } }],
  }, { ...identitySelect, title: true })
  return products.length === 1 && products[0].title?.trim() ? none : missing
}

/** Every decision observes one primary snapshot, including provenance and revocation. */
export const resolvePublicTourRoute = async (
  payload: Payload,
  headers: Headers,
  deadline = Date.now() + 750,
  requireRenderablePage = false,
): Promise<PublicTourRouteDecision> => {
  if (Date.now() >= deadline) throw new Error('Tour resolver deadline exceeded')
  const acquisition = payload.db.beginTransaction(
    payload.db.name === 'postgres' ? { isolationLevel: 'repeatable read', accessMode: 'read only' } : undefined,
  )
  let expired = false
  let timer: ReturnType<typeof setTimeout> | undefined
  // The adapter cannot cancel pool acquisition; release any transaction arriving late.
  void acquisition.then(async (lateTransactionID) => {
    if (expired && lateTransactionID) await payload.db.rollbackTransaction(lateTransactionID)
  }).catch(() => {
    if (expired) console.error('Expired tour transaction acquisition cleanup failed', { reason: 'transaction_cleanup_failed' })
  })
  let transactionID: Awaited<typeof acquisition>
  try {
    transactionID = await Promise.race([
      acquisition,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          expired = true
          reject(new Error('Tour resolver acquisition deadline exceeded'))
        }, Math.max(0, deadline - Date.now()))
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
  if (!transactionID) throw new Error('Tour lookup requires a consistent transaction')
  const req = { payload, transactionID, context: payload.db.name === 'postgres' ? { publicTourDeadline: deadline } : {} } as PayloadRequest
  try {
    let decision = await resolveInSnapshot(payload, req, headers)
    if (decision.action === 'none' && requireRenderablePage) {
      await applyReadBudget(payload, req)
      const scope = req.context.publicTourPage as {
        siteID: string | number; pageID?: string | number; locale: SupportedLocaleCode; pathname: string
      }
      // One adapter query avoids access hooks that swallow errors and release the snapshot.
      const page = scope.pageID ? await payload.db.findOne({
        collection: 'pages', locale: scope.locale, req,
        select: { title: true, hero: true, layout: true },
        where: { and: [{ id: { equals: scope.pageID } }, { site: { equals: scope.siteID } },
          { pathname: { equals: scope.pathname } }, { _status: { equals: 'published' } }] },
      }) : null
      // Adapter reads retain locale maps; select only the requested locale, without fallback.
      const localized = page as null | {
        title?: Partial<Record<SupportedLocaleCode, string>>
        hero?: Partial<Record<SupportedLocaleCode, { richText?: unknown }>>
        layout?: Partial<Record<SupportedLocaleCode, unknown[]>>
      }
      if (!hasRenderableLocalizedPageContent(localized ? {
        title: localized.title?.[scope.locale],
        hero: localized.hero?.[scope.locale],
        layout: localized.layout?.[scope.locale],
      } : null)) decision = missing
    }
    await applyReadBudget(payload, req)
    await payload.db.commitTransaction(transactionID)
    return decision
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID)
    throw error
  }
}
