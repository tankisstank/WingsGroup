import config from '@payload-config'
import { getServerSideSitemap } from 'next-sitemap'
import { getPayload } from 'payload'

import { getCurrentSite } from '@/utilities/siteContext'
import { getPageCanonicalPath } from '@/utilities/siteURLs'
import { getWingsGoPublicPath } from '@/utilities/wingsGoPageRoles'
import { isRuntimeResolvablePage } from '@/utilities/pageRuntimeResolvable'
import { getWingsGoVietnameseFallbackPath } from '@/utilities/wingsGoLocalePolicy'
import {
  getCanonicalSiteOrigin,
  getSiteSitemapLocales,
  getSiteSitemapURL,
} from '@/utilities/siteSEO'
import { hasMatchingWingSideTourWrapper } from '@/tours/wingsSideTourViewModel'
import {
  isWingsGroupEnglishPublicRoute,
  isWingsGroupV3ExactPublicInventoryEnabled,
} from '@/wingsgroup/corporateRoutes'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const site = await getCurrentSite()

  if (!site) {
    return new Response('Not found', { status: 404 })
  }

  const payload = await getPayload({ config })
  const settings = await payload.find({
    collection: 'site-settings',
    depth: 0,
    limit: 1,
    pagination: false,
    where: {
      site: {
        equals: site.id,
      },
    },
  })
  const settingsDoc = settings.docs[0]
  const usesExactWingsGroupInventory = isWingsGroupV3ExactPublicInventoryEnabled({
    settings: settingsDoc,
    siteCode: site.code,
  })
  const origin = getCanonicalSiteOrigin({
    requestOrigin: new URL(request.url).origin,
    settings: settingsDoc,
    site,
  })
  const dateFallback = new Date().toISOString()
  const sitemap = []

  const sitemapLocales = usesExactWingsGroupInventory
    ? isWingsGroupEnglishPublicRoute({ path: '/', settings: settingsDoc })
      ? (['vi', 'en'] as const)
      : (['vi'] as const)
    : getSiteSitemapLocales(site)

  for (const locale of sitemapLocales) {
    if (
      !usesExactWingsGroupInventory &&
      !(site.code === 'wings-go' && locale === 'en' && getWingsGoVietnameseFallbackPath('/posts'))
    ) {
      sitemap.push({
        loc: getSiteSitemapURL({
          defaultLocale: site.defaultLocale,
          locale,
          origin,
          path: '/posts',
        }),
        lastmod: settingsDoc?.updatedAt || dateFallback,
      })
    }

    if (site.code === 'wing-side') {
      sitemap.push({
        loc: getSiteSitemapURL({
          defaultLocale: site.defaultLocale,
          locale,
          origin,
          path: '/journeys',
        }),
        lastmod: settingsDoc?.updatedAt || dateFallback,
      })
    }

    const results = await payload.find({
      collection: 'pages',
      overrideAccess: false,
      draft: false,
      depth: 0,
      fallbackLocale: false,
      limit: 1000,
      locale,
      pagination: false,
      where: {
        and: [
          {
            site: {
              equals: site.id,
            },
          },
          {
            _status: {
              equals: 'published',
            },
          },
        ],
      },
      select: {
        hero: true,
        layout: true,
        slug: true,
        pathname: true,
        title: true,
        updatedAt: true,
        wingsGroupRoute: true,
      },
    })
    const tourResults =
      site.code === 'wing-side' || site.code === 'wings-go'
        ? await payload.find({
            collection: 'tour-products',
            overrideAccess: false,
            draft: false,
            depth: 0,
            fallbackLocale: false,
            limit: 1000,
            locale,
            pagination: false,
            where: {
              and: [{ site: { equals: site.id } }, { _status: { equals: 'published' } }],
            },
            select: {
              site: true,
              title: true,
              _status: true,
              slug: true,
              wrapperPage: true,
            },
          })
        : null
    if (site.code === 'wings-go' && (results.docs.length >= 1000 || (tourResults?.docs.length || 0) >= 1000)) {
      return new Response('Tour inventory exceeds sitemap lookup bound', { status: 503 })
    }
    const tourPaths = results.docs.map((page) => getPageCanonicalPath(page))
      .filter((path) => /^\/tour\/[^/]+$/u.test(path))
    const redirects = site.code === 'wings-go' && tourPaths.length
      ? await payload.find({
          collection: 'redirects', depth: 0, overrideAccess: false, pagination: false,
          limit: 1001, select: { from: true }, where: { from: { in: tourPaths } },
        })
      : null
    if ((redirects?.docs.length || 0) >= 1001) {
      return new Response('Tour redirects exceed sitemap lookup bound', { status: 503 })
    }
    const redirectPaths = new Set((redirects?.docs || []).map((redirect) => redirect.from))
    const toursBySlug = new Map(
      (tourResults?.docs || []).flatMap((tour) =>
        typeof tour.slug === 'string' && tour.slug ? ([[tour.slug, tour]] as const) : [],
      ),
    )

    const resolvablePages = []
    for (const page of results.docs) {
      const path = getPageCanonicalPath(page)
      if (site.code === 'wings-go' && /^\/tour\/[^/]+$/u.test(path)) {
        const matchingTours = (tourResults?.docs || []).filter((tour) =>
          tour.slug === path.slice('/tour/'.length) &&
          String(typeof tour.wrapperPage === 'object' ? tour.wrapperPage?.id : tour.wrapperPage) === String(page.id) &&
          String(typeof tour.site === 'object' ? tour.site?.id : tour.site) === String(site.id) &&
          tour._status === 'published' && Boolean(tour.title?.trim()),
        )
        if (matchingTours.length !== 1 || redirectPaths.has(path) ||
          tourPaths.filter((candidate) => candidate === path).length !== 1) continue
      }
      if (
        await isRuntimeResolvablePage({
          getResolvedTourDetailBySlug: async ({ slug }) => {
            const tour = toursBySlug.get(slug)
            return tour ? { tour } : null
          },
          hasMatchingWingSideTourWrapper,
          locale,
          page,
          pathname: path,
          settings: settingsDoc,
          siteCode: site.code,
        })
      ) {
        resolvablePages.push(page)
      }
    }

    sitemap.push(
      ...resolvablePages
        .filter((page) => Boolean(page?.pathname || page?.slug))
        .map((page) => ({
          loc: getSiteSitemapURL({
            defaultLocale: site.defaultLocale,
            locale,
            origin,
            path: getWingsGoPublicPath(site.code, getPageCanonicalPath(page)),
          }),
          lastmod: page.updatedAt || dateFallback,
        })),
    )
  }

  return getServerSideSitemap(
    sitemap.filter(
      (entry, index, entries) =>
        entries.findIndex((candidate) => candidate.loc === entry.loc) === index,
    ),
  )
}
