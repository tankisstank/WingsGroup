import 'dotenv/config'

import config from '../src/payload.config'
import { createLocalReq, getPayload } from 'payload'

import {
  assertWingsSideTourEditorialCatalog,
  loadWingsSideTourEditorialCatalog,
  wingsSideTourEditorialLocales,
  type EditorialSourceTour,
} from './lib/wingsSideTourEditorialLocalization'
import {
  assertDisposablePostgresTarget,
  loadFrozenSourceSnapshot,
} from './lib/wingsSideUs055Rehearsal.mjs'
import {
  applyWingsSideHiFiContentSeed,
  WINGSSIDE_HIFI_SEED_LOCALES,
  type WingsSideHiFiSeedPayload,
} from './lib/wingssideHiFiContentSeed'
import {
  buildUs055RehearsalHomeCredentials,
  loadWingsSideCredentialManifest,
} from './lib/wingsSideCredentials'
import { us055WhyTravelRoleSlugs } from './lib/wingsSideUs055HomeFixture'

const requiredConfirmation = 'disposable-postgres'
const adminEmail = 'wingsside-tour-editorial-rehearsal@internal.invalid'
const context = { disableRevalidate: true, rehearsal: true }
const wrapperLayout = [{ blockType: 'content' as const, columns: [] }]

const argumentValue = (name: string): string | undefined => {
  const inline = process.argv.find((argument) => argument.startsWith(`${name}=`))
  if (inline) return inline.slice(name.length + 1)
  const index = process.argv.indexOf(name)
  return index >= 0 ? process.argv[index + 1] : undefined
}

const assertDisposableDatabase = () => {
  if (process.env.WINGSSIDE_TOUR_EDITORIAL_REHEARSAL_ALLOW !== requiredConfirmation) {
    throw new Error(
      `Rehearsal seed requires WINGSSIDE_TOUR_EDITORIAL_REHEARSAL_ALLOW=${requiredConfirmation}`,
    )
  }
  if (process.env.PAYLOAD_DB_PUSH !== 'false') {
    throw new Error('Rehearsal seed requires PAYLOAD_DB_PUSH=false')
  }
  assertDisposablePostgresTarget(String(process.env.DATABASE_URL || ''))
}

const localizedBeforeData = (source: Record<string, unknown>, locale: string) => ({
  excludes: Array.isArray(source.excludes)
    ? source.excludes.map((item) => ({
        ...(item as Record<string, unknown>),
        label: `[BEFORE ${locale}] ${String((item as Record<string, unknown>).label || '')}`,
      }))
    : [],
  factSummary: {
    ...((source.factSummary as Record<string, unknown> | undefined) || {}),
    routeSummary: `[BEFORE ${locale}] route`,
  },
  includes: Array.isArray(source.includes)
    ? source.includes.map((item) => ({
        ...(item as Record<string, unknown>),
        label: `[BEFORE ${locale}] ${String((item as Record<string, unknown>).label || '')}`,
      }))
    : [],
  itineraryDays: Array.isArray(source.itineraryDays)
    ? source.itineraryDays.map((item) => {
        const day = item as Record<string, unknown>
        return {
          ...day,
          route: `[BEFORE ${locale}] ${String(day.route || '')}`,
          summary: `[BEFORE ${locale}] ${String(day.summary || '')}`,
          title: `[BEFORE ${locale}] ${String(day.title || '')}`,
        }
      })
    : [],
  meta: {
    breadcrumbLabel: `[BEFORE ${locale}] ${String(source.title || '')}`,
    description: `[BEFORE ${locale}] ${String(source.summary || '')}`,
    title: `[BEFORE ${locale}] ${String(source.title || '')}`,
  },
  primaryCTA: {
    ...((source.primaryCTA as Record<string, unknown> | undefined) || {}),
    label: `[BEFORE ${locale}] Plan`,
  },
  servicesSummary: {
    hotelSummary: `[BEFORE ${locale}] Hotels`,
    mealsSummary: `[BEFORE ${locale}] Meals`,
    operatorNotes: `[BEFORE ${locale}] Notes`,
    transportSummary: `[BEFORE ${locale}] Transport`,
  },
  summary: `[BEFORE ${locale}] ${String(source.summary || '')}`,
  title: `[BEFORE ${locale}] ${String(source.title || '')}`,
})

const main = async () => {
  assertDisposableDatabase()
  const sourceSnapshotPath = argumentValue('--source-snapshot')
  if (!sourceSnapshotPath) {
    throw new Error('Rehearsal seed requires --source-snapshot <frozen-source-snapshot-json>')
  }
  const frozenSource = await loadFrozenSourceSnapshot(sourceSnapshotPath)
  const sourceTours = frozenSource.snapshot.tours as Array<
    EditorialSourceTour & Record<string, unknown>
  >
  const catalogPath = argumentValue('--catalog')
  if (catalogPath) {
    const catalog = await loadWingsSideTourEditorialCatalog({ catalogPath, sourceTours })
    assertWingsSideTourEditorialCatalog({ catalog, sourceTours })
  }

  const payload = await getPayload({ config })
  try {
    if (!payload.db.packageName.includes('db-postgres')) {
      throw new Error(`Rehearsal requires PostgreSQL, observed ${payload.db.packageName}`)
    }
    const existingSite = await payload.find({
      collection: 'sites',
      depth: 0,
      limit: 2,
      overrideAccess: true,
      pagination: false,
      where: { code: { equals: 'wing-side' } },
    })
    const reuseSeededHome = process.argv.includes('--reuse-seeded-home')
    if (reuseSeededHome ? existingSite.docs.length !== 1 : existingSite.docs.length !== 0) {
      throw new Error(
        reuseSeededHome
          ? 'Rehearsal requires exactly one selectively seeded WingSide site'
          : 'Disposable rehearsal database is not empty',
      )
    }
    if (reuseSeededHome) {
      const existingTours = await payload.count({
        collection: 'tour-products',
        overrideAccess: true,
        where: { site: { equals: existingSite.docs[0]!.id } },
      })
      if (existingTours.totalDocs !== 0) {
        throw new Error('Selectively seeded WingSide fixture must not contain tour products')
      }
    }

    const user = await payload.create({
      collection: 'users',
      context,
      data: {
        email: adminEmail,
        name: 'WingSide Tour Editorial Rehearsal',
        password: 'rehearsal-only-password',
        role: 'super-admin',
      },
      overrideAccess: true,
    })
    const req = await createLocalReq({ user: { ...user, collection: 'users' } as never }, payload)
    const site = reuseSeededHome
      ? existingSite.docs[0]!
      : await payload.create({
          collection: 'sites',
          context,
          data: {
            code: 'wing-side',
            defaultLocale: 'vi',
            isActive: true,
            name: 'WingSide Rehearsal',
            primaryDomain: 'wingside.vn',
            supportedLocales: ['vi', 'en', 'it', 'es', 'pt'],
          },
          overrideAccess: true,
          req,
        })
    const fixtureMedia = reuseSeededHome
      ? await payload.find({
          collection: 'media',
          depth: 0,
          limit: 1,
          overrideAccess: true,
          pagination: false,
          req,
          where: { site: { equals: site.id } },
        })
      : { docs: [] }
    if (reuseSeededHome && fixtureMedia.docs.length !== 1) {
      throw new Error('Selectively seeded WingSide fixture requires resolvable media')
    }
    const slugToRehearsalTourID = new Map<string, number | string>()
    const hubs = await payload.find({
      collection: 'pages',
      draft: true,
      depth: 0,
      limit: 2,
      overrideAccess: true,
      req,
      where: { and: [{ site: { equals: site.id } }, { pathname: { equals: '/tour' } }] },
    })
    if (hubs.docs.length > 1) throw new Error('Rehearsal site has ambiguous /tour parents')
    const hub = hubs.docs[0] || await payload.create({
      collection: 'pages',
      context,
      data: {
        _status: 'draft', title: 'Tours', slug: 'tour', pathname: '/tour',
        site: site.id, hero: { type: 'none' }, layout: wrapperLayout,
      },
      draft: true,
      locale: 'en',
      overrideAccess: true,
      req,
    })

    for (const source of sourceTours) {
      const slug = String(source.slug)
      const page = await payload.create({
        collection: 'pages',
        context,
        data: {
          _status: 'published',
          hero: { type: 'none' },
          layout: wrapperLayout,
          meta: {
            breadcrumbLabel: source.title,
            description: source.summary,
            title: source.title,
          },
          pathname: `/tour/${slug}`,
          parentPage: hub.id,
          site: site.id,
          slug: `wing-side-${slug}`,
          title: source.title,
        },
        locale: 'en',
        overrideAccess: true,
        req,
      })
      // Localize the unowned wrapper before publishing its Tour in each locale.
      for (const locale of wingsSideTourEditorialLocales) {
        await payload.update({
          collection: 'pages',
          context,
          data: { title: `[BEFORE ${locale}] ${source.title}`, layout: wrapperLayout },
          id: page.id,
          locale,
          overrideAccess: true,
          req,
        })
      }
      const product = await payload.create({
        collection: 'tour-products',
        context,
        data: {
          _status: 'published',
          bcfg: source.bcfg || { template: 'dense-retail-default' },
          durationDays: Number(source.itineraryDays?.length || 1),
          durationNights: Math.max(0, Number(source.itineraryDays?.length || 1) - 1),
          excludes: (source.excludes || []).map((item) => ({ id: item.id, label: item.label })),
          factSummary: {
            routeSummary: String(
              (source.factSummary as Record<string, unknown> | undefined)?.routeSummary || '',
            ),
          },
          heroMedia: fixtureMedia.docs[0]?.id,
          includes: (source.includes || []).map((item) => ({ id: item.id, label: item.label })),
          itineraryDays: (
            source.itineraryDays?.length
              ? source.itineraryDays
              : [
                  {
                    dayNumber: 1,
                    route: String(source.routeSummary || 'Rehearsal route'),
                    summary: '[BEFORE en] Sealed source inventory rehearsal placeholder',
                    title: '[BEFORE en] Source itinerary',
                  },
                ]
          ).map((day) => ({
            accommodation: day.accommodation,
            dayNumber: day.dayNumber,
            meals: day.meals,
            route: day.route,
            summary: day.summary,
            title: day.title,
            transport: day.transport,
          })),
          market: source.market || 'vietnam',
          meta: {
            breadcrumbLabel: source.title,
            description: source.summary,
            title: source.title,
          },
          primaryCTA: { label: 'Plan my trip', mode: 'inquiry' },
          servicesSummary: {},
          site: site.id,
          slug,
          summary: source.summary,
          title: source.title,
          wrapperPage: page.id,
        } as never,
        locale: 'en',
        overrideAccess: true,
        req,
      })
      const persistedSource = (await payload.findByID({
        collection: 'tour-products',
        depth: 0,
        fallbackLocale: false,
        id: product.id,
        locale: 'en',
        overrideAccess: true,
        req,
      })) as unknown as Record<string, unknown>
      if (slugToRehearsalTourID.has(slug)) {
        throw new Error(`Frozen source has a duplicate slug: ${slug}`)
      }
      slugToRehearsalTourID.set(slug, product.id)
      for (const locale of wingsSideTourEditorialLocales) {
        await payload.update({
          collection: 'tour-products',
          context,
          data: localizedBeforeData(persistedSource, locale) as never,
          id: product.id,
          locale,
          overrideAccess: true,
          req,
        })
      }
    }
    let homeSeedReport:
      | Awaited<ReturnType<typeof applyWingsSideHiFiContentSeed>>
      | undefined
    let homeIdempotenceReport:
      | Awaited<ReturnType<typeof applyWingsSideHiFiContentSeed>>
      | undefined
    if (reuseSeededHome) {
      const homeCredentials = buildUs055RehearsalHomeCredentials(
        await loadWingsSideCredentialManifest(),
      )
      const whyTourSlots = us055WhyTravelRoleSlugs.map(({ key, slug }) => {
        const rehearsalTourID = slugToRehearsalTourID.get(slug)
        if (rehearsalTourID === undefined) {
          throw new Error(`Approved Why Travel tour ${slug} is absent from the frozen source`)
        }
        return {
          key,
          selectionMode: 'manual' as const,
          tour: rehearsalTourID,
        }
      })
      homeSeedReport = await applyWingsSideHiFiContentSeed({
        homeCredentials,
        homeWhyTourSlots: whyTourSlots,
        locale: 'all',
        payload: payload as unknown as WingsSideHiFiSeedPayload,
        req,
        siteCode: 'wing-side',
      })
      if (
        homeSeedReport.summary.missingPages !== 0 ||
        homeSeedReport.summary.validationGaps !== 0 ||
        homeSeedReport.summary.totalTargets !== 40 ||
        homeSeedReport.mutatedPages !== 40 ||
        homeSeedReport.localesFetched?.length !== WINGSSIDE_HIFI_SEED_LOCALES.length ||
        !homeSeedReport.planForm.ok
      ) {
        const gaps = homeSeedReport.pages
          .filter((page) => page.hasContractGap)
          .map(({ locale, pathname, validationIssues }) => ({
            locale,
            pathname,
            validationIssues,
          }))
        throw new Error(
          `WingSide hi-fi fixture seed is incomplete: ${JSON.stringify({
            gaps,
            planForm: homeSeedReport.planForm,
            summary: homeSeedReport.summary,
          })}`,
        )
      }
      homeIdempotenceReport = await applyWingsSideHiFiContentSeed({
        homeCredentials,
        homeWhyTourSlots: whyTourSlots,
        locale: 'all',
        payload: payload as unknown as WingsSideHiFiSeedPayload,
        req,
        siteCode: 'wing-side',
      })
      if (
        homeIdempotenceReport.mutatedPages !== 0 ||
        homeIdempotenceReport.summary.missingPages !== 0 ||
        homeIdempotenceReport.summary.validationGaps !== 0 ||
        homeIdempotenceReport.summary.unchanged !== 40 ||
        homeIdempotenceReport.summary.wouldMutate !== 0 ||
        !homeIdempotenceReport.planForm.ok
      ) {
        throw new Error(
          `WingSide hi-fi fixture seed is not idempotent: ${JSON.stringify(
            homeIdempotenceReport.summary,
          )}`,
        )
      }
      const homePages = await payload.find({
        collection: 'pages',
        depth: 0,
        fallbackLocale: false,
        limit: 2,
        locale: 'en',
        overrideAccess: true,
        pagination: false,
        req,
        where: {
          and: [
            { site: { equals: site.id } },
            { pathname: { equals: '/' } },
            { 'wingsSideHiFi.routeVariant': { equals: 'home' } },
          ],
        },
      })
      if (homePages.docs.length !== 1) {
        throw new Error(`Expected one seeded WingSide Home page, found ${homePages.docs.length}`)
      }
    }
    console.log(
      JSON.stringify({
        adminEmail,
        adapter: payload.db.packageName,
        homeHiFiLocales: homeSeedReport?.localesFetched?.length || 0,
        homeHiFiSecondPassUnchanged: homeIdempotenceReport?.summary.unchanged || 0,
        homeWhyTravelRoles: reuseSeededHome ? us055WhyTravelRoleSlugs.length : 0,
        locales: 5,
        siteID: site.id,
        tours: sourceTours.length,
        wrapperPages: sourceTours.length,
      }),
    )
  } finally {
    await payload.destroy()
  }
}

void main().then(
  () => process.exit(0),
  (error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  },
)
