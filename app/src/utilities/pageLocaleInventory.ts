import configPromise from '@payload-config'
import { getPayload, type PayloadRequest } from 'payload'

import { getCurrentSite } from './siteContext'
import { hasRenderableLocalizedPageContent, isRuntimeResolvablePage } from './pageRuntimeResolvable'
import { getSiteSitemapLocales } from './siteSEO'
import type { SupportedLocaleCode } from './sitePaths'
import { hasMatchingWingSideTourWrapper } from '@/tours/wingsSideTourViewModel'
import { getCurrentSiteSettings } from './getSiteSettings'
import { getWingsGoVietnameseFallbackPath } from './wingsGoLocalePolicy'
import { resolvePublicTourRoute } from '@/tours/publicTourRoute'
import { domainCandidates } from './siteDomains'
import { cache } from 'react'

type PayloadLike = Pick<Awaited<ReturnType<typeof getPayload>>, 'find'>

// Header and metadata share the same public snapshot lookup within one render.
const resolveTourLocale = cache(async (
  payload: PayloadLike, host: string, publicPath: string,
  siteID: string | number, pathname: string, locale: SupportedLocaleCode,
) =>
  resolvePublicTourRoute(payload as Awaited<ReturnType<typeof getPayload>>, new Headers({
    'x-site-host': host,
    'x-public-path': publicPath,
  }), Date.now() + 750, async (req: PayloadRequest) => {
    const result = await payload.find({
      collection: 'pages', depth: 0, draft: false, fallbackLocale: false,
      limit: 1, locale, overrideAccess: false, pagination: false, req,
      select: { hero: true, layout: true, title: true },
      where: { and: [{ site: { equals: siteID } }, { pathname: { equals: pathname } },
        { _status: { equals: 'published' } }] },
    })
    return hasRenderableLocalizedPageContent(result.docs?.[0])
  }),
)

const normalizePathname = (pathname: string): string => {
  if (!pathname || pathname === '/') return '/'
  return pathname.startsWith('/') ? pathname.replace(/\/+$/, '') || '/' : `/${pathname}`
}

export const queryPublishedPageLocalesByExactPath = async ({
  payload: payloadOverride,
  requestedPath,
}: {
  payload?: PayloadLike
  requestedPath: string
}): Promise<SupportedLocaleCode[]> => {
  const payload = payloadOverride || (await getPayload({ config: configPromise }))
  const site = await getCurrentSite()
  const settings = site.code === 'wings-group' ? await getCurrentSiteSettings() : undefined
  const locales = getSiteSitemapLocales(site)
  const normalizedPathname = normalizePathname(requestedPath)
  const siteID = typeof site === 'object' && site ? site.id : site
  const publishedLocales: SupportedLocaleCode[] = []

  for (const candidateLocale of locales) {
    if (site.code === 'wings-go' && /^\/tour\/[^/]+$/u.test(normalizedPathname)) {
      try {
        const decision = await resolveTourLocale(
          payload,
          domainCandidates(site.primaryDomain)[0] || '',
          `${candidateLocale === site.defaultLocale ? '' : `/${candidateLocale}`}${normalizedPathname}`,
          siteID,
          normalizedPathname,
          candidateLocale,
        )
        if (decision.action === 'none') publishedLocales.push(candidateLocale)
      } catch {
        console.warn('Tour locale publication lookup unavailable', normalizedPathname, candidateLocale)
      }
      continue
    }
    if (
      site.code === 'wings-go' &&
      candidateLocale === 'en' &&
      getWingsGoVietnameseFallbackPath(normalizedPathname)
    ) {
      continue
    }
    const result = await payload.find({
      collection: 'pages',
      depth: 0,
      draft: false,
      fallbackLocale: false,
      limit: 1,
      locale: candidateLocale,
      overrideAccess: false,
      pagination: false,
      select: {
        hero: true,
        layout: true,
        pathname: true,
        slug: true,
        title: true,
        wingsGroupRoute: true,
      },
      where: {
        and: [
          {
            site: {
              equals: siteID,
            },
          },
          {
            pathname: {
              equals: normalizedPathname,
            },
          },
          {
            _status: {
              equals: 'published',
            },
          },
        ],
      },
    })

    if (
      await isRuntimeResolvablePage({
        getResolvedTourDetailBySlug: async ({ locale, slug }) => {
          const tourResult = await payload.find({
            collection: 'tour-products',
            depth: 0,
            draft: false,
            fallbackLocale: false,
            limit: 1,
            locale,
            overrideAccess: false,
            pagination: false,
            select: {
              wrapperPage: true,
            },
            where: {
              and: [
                { site: { equals: siteID } },
                { slug: { equals: slug } },
                { _status: { equals: 'published' } },
              ],
            },
          })
          const tour = tourResult.docs?.[0]

          return tour ? { tour } : null
        },
        hasMatchingWingSideTourWrapper,
        locale: candidateLocale,
        page: result.docs?.[0],
        pathname: normalizedPathname,
        settings,
        siteCode: typeof site === 'object' ? site.code : undefined,
      })
    ) {
      publishedLocales.push(candidateLocale)
    }
  }

  return publishedLocales
}
