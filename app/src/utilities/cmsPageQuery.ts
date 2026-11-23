import configPromise from '@payload-config'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import { cache } from 'react'

import {
  hasTrustedWingsGroupSettings,
  getWingsGroupRouteDefinition,
  isWingsGroupRoutePublic,
  isWingsGroupV3PublicSurfacePathAllowed,
} from '@/wingsgroup/corporateRoutes'
import { createWingsGroupLocalPreviewPayloadReq } from '@/wingsgroup/localPreview'
import { buildWingsGroupPendingPolicyPage } from '@/wingsgroup/pendingPolicyPage'
import { getCurrentSiteSettings } from '@/utilities/getSiteSettings'
import type { SupportedLocaleCode } from '@/utilities/sitePaths'
import { appendSiteWhere, getCurrentSite } from '@/utilities/siteContext'
import { hydrateScopedWingsGroupMediaRelations } from '@/utilities/wingsGroupMediaRelations'
import { isAuthorizedDraftMode } from '@/utilities/previewHandoff'

const readPageByPath = async ({
  depth = 3,
  locale,
  publishedOnly = false,
  requestedPath,
}: {
  depth?: number
  locale?: SupportedLocaleCode
  publishedOnly?: boolean
  requestedPath: string
}) => {
  const draft = !publishedOnly && await isAuthorizedDraftMode(['pages', 'tour-campaigns', 'tour-products'])
  const site = await getCurrentSite()
  const settings = await getCurrentSiteSettings()

  if (
    !draft &&
    !isWingsGroupV3PublicSurfacePathAllowed({
      locale: locale || 'vi',
      path: requestedPath,
      settings,
      siteCode: site.code,
    })
  ) {
    return null
  }

  const payload = await getPayload({ config: configPromise })
  const previewReq = draft
    ? await createWingsGroupLocalPreviewPayloadReq({ headers: await headers(), payload })
    : undefined
  const segments = requestedPath.split('/').filter(Boolean)
  const candidateSlug = segments[segments.length - 1] || 'home'
  const candidateSlugs = [candidateSlug, `${site.code}-${candidateSlug}`]
  const where = await appendSiteWhere({
    or: [
      {
        pathname: {
          equals: requestedPath,
        },
      },
      {
        slug: {
          in: candidateSlugs,
        },
      },
    ],
  })

  const findPage = async (requestedLocale?: SupportedLocaleCode) => {
    const scopedWhere = draft
      ? where
      : {
          and: [
            where,
            {
              _status: {
                equals: 'published',
              },
            },
          ],
        }

    const result = await payload.find({
      collection: 'pages',
      draft,
      fallbackLocale: false,
      locale: requestedLocale,
      depth,
      limit: 1,
      pagination: false,
      overrideAccess: draft,
      req: previewReq,
      where: scopedWhere,
    })

    const page = result.docs?.[0] || null
    return page ? hydrateScopedWingsGroupMediaRelations(page, site) : null
  }

  const hasRenderableLocalizedContent = (page: Awaited<ReturnType<typeof findPage>>) => {
    const placeholderTitles = new Set(['page', 'pagina', 'página', 'trang'])

    if (!page) return false
    if (Array.isArray(page.layout) && page.layout.length > 0) return true
    if (page.hero?.richText) return true

    return (
      typeof page.title === 'string' &&
      page.title.trim().length > 0 &&
      !placeholderTitles.has(page.title.trim().toLowerCase())
    )
  }

  const localizedPage = await findPage(locale)
  const pendingPolicyPage =
    !draft &&
    locale === 'vi' &&
    isWingsGroupV3PublicSurfacePathAllowed({
      locale: 'vi',
      path: requestedPath,
      settings,
      siteCode: site.code,
    })
      ? hasTrustedWingsGroupSettings(settings)
        ? buildWingsGroupPendingPolicyPage({
            path: requestedPath,
            siteID: site.id,
          })
        : null
      : null

  const localizedPagePath = localizedPage
    ? localizedPage.pathname || (localizedPage.slug === 'home' ? '/' : localizedPage.slug)
    : null
  const hasWrongWingsGroupRouteFallback =
    site.code === 'wings-group' &&
    getWingsGroupRouteDefinition(requestedPath) !== null &&
    localizedPagePath !== requestedPath

  if (hasWrongWingsGroupRouteFallback || !hasRenderableLocalizedContent(localizedPage)) {
    return pendingPolicyPage
  }
  // Draft mode is an authenticated editorial preview perimeter. Preserve its
  // existing locale and slug-fallback behavior without widening public reads.
  if (draft) return localizedPage

  if (
    isWingsGroupV3PublicSurfacePathAllowed({
      locale: locale || 'vi',
      path: requestedPath,
      settings,
      siteCode: site.code,
    }) &&
    isWingsGroupRoutePublic({
      locale: locale || 'vi',
      page: localizedPage,
      settings,
      siteCode: site.code,
    })
  ) {
    return localizedPage
  }

  return pendingPolicyPage
}

const readAnonymousPage = cache((requestedPath: string, locale?: SupportedLocaleCode, depth = 3) =>
  readPageByPath({ requestedPath, locale, depth }),
)

export const queryPageByPath = async (args: Parameters<typeof readPageByPath>[0]) => {
  // Preview grants can expire during a render. Recheck callers carrying cookies on every read.
  if ((await headers()).get('cookie')) return readPageByPath(args)
  return readAnonymousPage(args.requestedPath, args.locale, args.depth ?? 3)
}
