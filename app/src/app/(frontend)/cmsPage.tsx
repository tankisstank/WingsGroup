import type { Metadata } from 'next'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import { PreviewStatusBanner } from '@/components/PreviewStatusBanner'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { notFound } from 'next/navigation'
import React from 'react'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import { RenderHero } from '@/heros/RenderHero'
import { resolveHeroPresentationConfig } from '@/heros/presentations/resolver'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { WingsGoTourCatalogSection } from '@/tours/WingsGoTourCatalogSection'
import { WingsGoHomepageSections } from '@/tours/WingsGoHomepageSections'
import { getWingsGoFeaturedTours, type WingsGoCatalogPage } from '@/tours/wingsGoCatalog'
import { generateMeta } from '@/utilities/generateMeta'
import { getCurrentLocale, getCurrentSite, getCurrentSitePrefix } from '@/utilities/siteContext'
import { JsonLd } from '@/components/JsonLd'
import { Playback } from '@/tourVideo/Playback'
import { relationKey, videoSnapshot } from '@/tourVideo/snapshot'
import PageClient from './[...slug]/page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { RelatedPages } from '@/components/RelatedPages'
import {
  buildBreadcrumbListJSONLD,
  buildFAQPageJSONLD,
  buildWebPageJSONLD,
} from '@/utilities/structuredData'
import { buildPageBreadcrumbItems, type BreadcrumbPage } from '@/utilities/breadcrumbs'
import { getCurrentSiteSettings } from '@/utilities/getSiteSettings'
import { resolveSiteHotlines } from '@/utilities/siteHotlines'
import { getPageCanonicalPath } from '@/utilities/siteURLs'
import { getCopyLocale } from '@/utilities/locales'
import type { SupportedLocaleCode } from '@/utilities/sitePaths'
import { getCanonicalSiteOrigin } from '@/utilities/siteSEO'
import { queryPublishedPageLocalesByExactPath } from '@/utilities/pageLocaleInventory'
import {
  getWingsGroupRouteDefinition,
  isWingsGroupPendingPolicyRouteRenderable,
  WINGSGROUP_LEGAL_IDENTITY,
} from '@/wingsgroup/corporateRoutes'
import { queryPageByPath } from '@/utilities/cmsPageQuery'
import {
  isRetailTourEnabledSiteCode,
  isStructuredTourDetailEnabledSiteCode,
} from '@/utilities/siteCapabilities'
import {
  getResolvedScheduleData,
  getResolvedTourDetailBySlug,
  getTourCampaignBySlug,
  getToursByMarketRoute,
} from '@/tours/queries'
import {
  getWingsGoScheduleSnapshot,
} from '@/tours/wingsGoSchedule'
import {
  TourCampaignPage,
  TourDetailPage,
  TourMarketPage,
  TourSchedulePage,
} from '@/tours/StructuredPages'
import { readSafeTourEnquiryContext } from '@/tours/enquiryContext'
import { buildStructuredTourBreadcrumbItems } from '@/tours/structuredTourBreadcrumbs'
import {
  hasMatchingWingSideTourWrapper,
  sanitizeWingSidePublicText,
} from '@/tours/wingsSideTourViewModel'
import { WingsSideHiFiPageBody } from '@/components/WingsSideHiFi/WingsSideHiFiPageBody'
import {
  resolveWingsSideHiFiPageBodyModel,
  shouldRenderWingsSideHiFiPageBody,
} from '@/utilities/wingsSideHiFiDispatch'
import type { WingsSideHiFiPageSource } from '@/utilities/wingsSideHiFiPageModel'
import { filterCmsLayoutBlocksForHiFiComposer } from '@/utilities/wingsSideHiFiComposer'
import { isWingsGroupV3HomeLayout } from '@/components/WingsGroupV3/model'
import { WingsGroupConsultationDialog } from '@/components/WingsGroupV3/ConsultationDialog'
import {
  getWingsGroupEditorialArchiveOpenGraphMedia,
  queryWingsGroupEditorialFallbackMedia,
  WINGSGROUP_EDITORIAL_ARCHIVE_PATH,
} from '@/utilities/wingsGroupEditorial'
import { hydrateWingsSideHomeCuration, projectWingsSideHomeCuration } from '@/tours/homeCuration'
import type { Form as FormType } from '@payloadcms/plugin-form-builder/types'
import type { Form as PayloadForm } from '@/payload-types'
import { getAuthorizedPreviewHandoff } from '@/utilities/previewHandoff'
import { isStructuredTourWrapper } from '@/tours/publicTourRoute'
import { getWingsGoSourcePath, WINGSGO_INTRODUCTION_PATH } from '@/utilities/wingsGoPageRoles'

type CmsPathArgs = {
  requestedPath: string
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

export async function renderCmsPageByPath({
  requestedPath,
  searchParams: searchParamsPromise,
}: CmsPathArgs) {
  const handoff = await getAuthorizedPreviewHandoff(['pages', 'tour-campaigns', 'tour-products'])
  const draft = handoff?.mode === 'draft'
  const preview = Boolean(handoff)
  const searchParams = searchParamsPromise ? await searchParamsPromise : {}
  const locale = await getCurrentLocale()
  const sitePrefix = await getCurrentSitePrefix()
  const site = await getCurrentSite()
  const sourcePath = getWingsGoSourcePath(site.code, requestedPath)
  const url = `${sitePrefix}${requestedPath === '/' ? '' : requestedPath}`.replace(/\/+/g, '/')
  const page = await queryPageByPath({
    locale,
    requestedPath: sourcePath,
  })

  if (!page) {
    return <PayloadRedirects url={url} />
  }
  if (handoff?.collection === 'pages' && String(handoff.documentID) !== String(page.id)) {
    notFound()
  }

  const settings = await getCurrentSiteSettings()
  const canonicalOrigin = getCanonicalSiteOrigin({ settings, site })
  const canonicalPath = getPageCanonicalPath({ pathname: requestedPath }, locale, site.defaultLocale)
  const breadcrumbItems = buildPageBreadcrumbItems({
    defaultLocale: site.defaultLocale,
    locale,
    page: { ...page, pathname: requestedPath } as BreadcrumbPage,
    settings,
    siteCode: site.code,
  })
  const relatedPages = (page as { relatedPages?: Parameters<typeof RelatedPages>[0]['pages'] })
    .relatedPages
  const structuredPage = await resolveStructuredTourPage({
    locale,
    requestedPath,
    searchParams,
    wrapperPageID: page.id,
  })
  if (handoff?.collection === 'tour-products' && !structuredPage) notFound()

  // Structured tour detail: tighter vertical rhythm under fixed header.
  const isStructuredTour = Boolean(structuredPage)
  const isWingsGoHomepage = site.code === 'wings-go' && requestedPath === WINGSGO_INTRODUCTION_PATH
  const wingsGoFeaturedTours = isWingsGoHomepage
    ? await getWingsGoFeaturedTours({
        limit: 4,
        locale: getCopyLocale(locale),
        payload: await getPayload({ config: configPromise }),
        site: { code: String(site.code), id: site.id },
      })
    : undefined
  const pageWithWingsGoCatalog = page as typeof page & {
    wingsGoTourCatalog?: { enabled?: boolean | null } | null
  }
  const useWingsGoTourCatalog =
    !isStructuredTour &&
    site.code === 'wings-go' &&
    (requestedPath === '/' || requestedPath === '/tour') &&
    pageWithWingsGoCatalog.wingsGoTourCatalog?.enabled === true
  const catalogLayout = useWingsGoTourCatalog
    ? page.layout.filter((block) => {
        const candidate = block as { blockType?: string; title?: string | null }
        return !(
          candidate.blockType === 'featureGrid' &&
          (candidate.title === 'Các chương trình outbound nổi bật' ||
            candidate.title === 'Current outbound highlights')
        )
      })
    : page.layout
  const renderedLayout = isWingsGoHomepage
    ? catalogLayout.filter(
        (block) => block.blockType !== 'featureGrid' && block.blockType !== 'pricingTable',
      )
    : catalogLayout
  const renderedBreadcrumbItems = isStructuredTour
    ? buildStructuredTourBreadcrumbItems({
        baseItems: breadcrumbItems,
        canonicalPath,
        locale,
        pageTitle: page.title,
        searchParams,
        siteCode: site.code,
      })
    : breadcrumbItems

  // Tranche B1: dedicated hi-fi Home/Plan body replaces legacy hero/blocks/related.
  let hiFiModel = resolveWingsSideHiFiPageBodyModel({
    locale,
    page: page as WingsSideHiFiPageSource,
    publicPathname: requestedPath,
  })

  if (hiFiModel && ['home', 'destinations', 'styles'].includes(hiFiModel.routeVariant)) {
    const payload = await getPayload({ config: configPromise })
    let homeSource = hiFiModel.routeVariant === 'home' ? hiFiModel.routeContent : undefined
    if (!homeSource) {
      const siteID = typeof page.site === 'object' && page.site ? page.site.id : page.site
      const homePages = await payload.find({
        collection: 'pages',
        depth: 3,
        fallbackLocale: false,
        limit: 2,
        draft,
        locale,
        overrideAccess: true,
        pagination: false,
        where: {
          and: [
            { site: { equals: siteID } },
            { 'wingsSideHiFi.enabled': { equals: true } },
            { 'wingsSideHiFi.routeVariant': { equals: 'home' } },
            ...(draft ? [] : [{ _status: { equals: 'published' as const } }]),
          ],
        },
      })
      homeSource =
        homePages.docs.length === 1
          ? ((homePages.docs[0].wingsSideHiFi as { home?: Record<string, unknown> } | undefined)
              ?.home ?? undefined)
          : undefined
    }
    const hydratedHome = await hydrateWingsSideHomeCuration({
      home: homeSource,
      locale,
      pageSite: page.site,
      payload,
    })
    hiFiModel = {
      ...hiFiModel,
      homeCuration: projectWingsSideHomeCuration({
        home: hydratedHome,
        locale,
        pageSite: page.site,
      }),
    }
  }

  // Populate conversion form relationship when only an id is stored.
  const hiFiFormVariant =
    hiFiModel?.routeVariant === 'plan' || hiFiModel?.routeVariant === 'contact'
      ? hiFiModel.routeVariant
      : null
  if (
    hiFiModel &&
    hiFiFormVariant &&
    hiFiModel.routeContent &&
    typeof (hiFiModel.routeContent as { form?: unknown }).form !== 'object'
  ) {
    const formRef = (
      page as {
        wingsSideHiFi?: {
          contact?: { form?: number | string | null }
          plan?: { form?: number | string | null }
        }
      }
    ).wingsSideHiFi?.[hiFiFormVariant]?.form
    if (formRef != null) {
      try {
        const payload = await getPayload({ config: configPromise })
        const formDoc = await payload.findByID({
          collection: 'forms',
          depth: 2,
          id: formRef,
          overrideAccess: draft,
        })
        hiFiModel = {
          ...hiFiModel,
          routeContent: {
            ...(hiFiModel.routeContent || {}),
            form: formDoc,
          },
        }
      } catch {
        // Leave unpopulated; the conversion page shows a linked-form warning.
      }
    }
  }

  // Also accept an existing layout formBlock when the hi-fi relationship is empty.
  if (hiFiModel && hiFiFormVariant && hiFiModel.routeContent) {
    const content = hiFiModel.routeContent as { form?: unknown }
    if (!content.form && Array.isArray(page.layout)) {
      const formBlock = page.layout.find((block) => {
        if (!block || typeof block !== 'object' || !('blockType' in block) || !('form' in block)) {
          return false
        }
        const blockType = String((block as { blockType?: unknown }).blockType || '')
        return (
          (blockType === 'formBlock' || blockType === 'form') &&
          (block as { form?: unknown }).form &&
          typeof (block as { form?: unknown }).form === 'object'
        )
      }) as { form?: unknown } | undefined
      if (formBlock?.form) {
        hiFiModel = {
          ...hiFiModel,
          routeContent: { ...content, form: formBlock.form },
        }
      }
    }
  }

  const useHiFiBody = shouldRenderWingsSideHiFiPageBody({
    model: hiFiModel,
    publicPathname: requestedPath,
    siteCode: site.code,
  })
  const hiFiHeroPresentation = useHiFiBody
    ? resolveHeroPresentationConfig({ hero: page.hero, siteDefaults: settings?.heroDefaults })
    : null
  const consumedHiFiForm =
    hiFiFormVariant && hiFiModel?.routeContent
      ? (hiFiModel.routeContent as { form?: unknown }).form
      : null
  const hiFiReusableBlocks = filterCmsLayoutBlocksForHiFiComposer(page.layout, consumedHiFiForm)
  const useWingsGroupV3Home =
    site.code === 'wings-group' &&
    requestedPath === '/' &&
    settings?.wingsGroupV3?.enabled === true &&
    isWingsGroupV3HomeLayout(page.layout)
  const isWingsGoContactPage = site.code === 'wings-go' && requestedPath === '/lien-he'
  const wingsGroupRoute =
    site.code === 'wings-group' && settings?.wingsGroupV3?.enabled === true
      ? getWingsGroupRouteDefinition(requestedPath)
      : null
  const useWingsGroupV3Surface = Boolean(wingsGroupRoute)
  const isWingsGroupV3LocalPreview = draft && useWingsGroupV3Surface
  const isWingsGroupPendingPolicy = Boolean(page && '__wingsGroupPendingPolicy' in page)
  const shouldRenderBreadcrumbs = !useHiFiBody && !useWingsGroupV3Home
  const hotlines = resolveSiteHotlines(settings, site?.code)

  return (
    <article
      className={[
        useWingsGroupV3Home ? 'wingsgroup-v3-home' : '',
        useWingsGroupV3Surface ? 'wingsgroup-v3-surface' : '',
        isWingsGroupPendingPolicy ? 'wingsgroup-v3-route-policy' : '',
        useHiFiBody
          ? 'pb-16 md:pb-20'
          : isStructuredTour
            ? 'pb-16 md:pb-20'
            : useWingsGoTourCatalog
              ? 'pt-4 pb-24 md:pt-6'
              : 'pt-16 pb-24',
      ]
        .filter(Boolean)
        .join(' ')}
      data-hifi-body={useHiFiBody || isWingsGroupV3LocalPreview ? 'true' : 'false'}
      data-hifi-composer={useHiFiBody ? 'true' : 'false'}
      data-wingsgroup-v3-home={useWingsGroupV3Home ? 'true' : 'false'}
      data-wingsgroup-v3-surface={useWingsGroupV3Surface ? 'true' : 'false'}
      data-wingsgroup-pending-policy={isWingsGroupPendingPolicy ? 'true' : 'false'}
      data-wingsgroup-v3-route={wingsGroupRoute?.archetype}
    >
      <JsonLd
        data={[
          buildWebPageJSONLD({
            canonicalOrigin,
            description: page.meta?.description,
            path: canonicalPath,
            settings,
            title: page.meta?.title || page.title,
          }),
          buildBreadcrumbListJSONLD(
            renderedBreadcrumbItems.map((item) => ({ name: item.label, path: item.path })),
            settings,
            { canonicalOrigin },
          ),
          // Only emit Q&A that this route renders through RenderBlocks. Hi-fi
          // and structured-tour pages have separate bodies and therefore do
          // not inherit FAQ markup from their unused CMS layout.
          !structuredPage && !useHiFiBody ? buildFAQPageJSONLD(catalogLayout) : null,
        ]}
      />
      <PageClient />
      <PayloadRedirects disableNotFound url={url} />

      {handoff ? (
        <PreviewStatusBanner
          collection={handoff.collection}
          hasPublishedVersion={handoff.hasPublishedVersion}
          locale={locale}
          mode={handoff.mode}
        />
      ) : null}

      {preview ? (
        <LivePreviewListener
          previewIdentity={{
            collection: handoff?.collection || 'pages',
            documentID: handoff?.documentID || page.id,
            locale,
            mode: handoff?.mode || (page._status === 'draft' ? 'draft' : 'published'),
            path: requestedPath,
            siteCode: site.code,
          }}
        />
      ) : null}

      {shouldRenderBreadcrumbs ? (
        <Breadcrumbs
          className={
            useWingsGroupV3Surface
              ? 'wingsgroup-v3-breadcrumb container'
              : isStructuredTour
                ? 'wingsside-tour-breadcrumb container pb-3 pt-4 md:pt-5'
                : useWingsGoTourCatalog
                  ? 'container pb-2 text-sm text-muted-foreground'
                  : undefined
          }
          items={renderedBreadcrumbItems}
          linkClassName={
            useWingsGroupV3Surface
              ? 'wingsgroup-v3-breadcrumb__link'
              : isStructuredTour
                ? 'wingsside-tour-breadcrumb__link'
                : undefined
          }
        />
      ) : null}

      {structuredPage ? (
        <>
          {structuredPage}
          <RelatedPages locale={locale} pages={relatedPages} siteCode={site.code} />
        </>
      ) : useHiFiBody && hiFiModel ? (
        <WingsSideHiFiPageBody
          locale={locale}
          model={hiFiModel}
          publicPathname={requestedPath}
          reusableBlocks={hiFiReusableBlocks}
          searchParams={searchParams}
          heroPresentation={hiFiHeroPresentation}
        />
      ) : (
        <>
          {isWingsGoContactPage ? (
            <section
              aria-labelledby="wingsgo-contact-title"
              className="container theme-section pb-8 pt-10 md:pb-12 md:pt-14"
              data-wingsgo-contact-hero="true"
            >
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--site-brand)]">
                {locale === 'en' ? 'Explore the world with WingsGo!' : 'Cùng WingsGo khám phá thế giới!'}
              </p>
              <h1
                className="mt-3 max-w-4xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl md:text-5xl"
                id="wingsgo-contact-title"
              >
                {locale === 'en' ? (
                  <>BOOK A TOUR OR GET <span className="text-[var(--site-accent)]">FREE ADVICE</span></>
                ) : (
                  <>ĐẶT TOUR HOẶC NHẬN TƯ VẤN <span className="text-[var(--site-accent)]">MIỄN PHÍ</span></>
                )}
              </h1>
            </section>
          ) : useWingsGoTourCatalog ? null : (
            <RenderHero
              {...page.hero}
              heroFeaturedTours={wingsGoFeaturedTours}
              resolvedLocale={locale}
              siteHeroDefaults={settings?.heroDefaults}
              allowWingsGroupDevelopmentMedia={draft && useWingsGroupV3Surface}
              wingsGroupV3Enabled={useWingsGroupV3Surface}
              showMediaCaption={!(site.code === 'wings-go' && requestedPath === '/campaign')}
            />
          )}
          {isWingsGoHomepage ? (
            <WingsGoHomepageSections
              featuredTours={wingsGoFeaturedTours}
              locale={getCopyLocale(locale)}
              policy={settings?.homepageDeparturePolicy}
            />
          ) : null}
          {useWingsGoTourCatalog ? (
            <WingsGoTourCatalogSection
              locale={getCopyLocale(locale)}
              page={page as unknown as WingsGoCatalogPage}
              searchParams={searchParams}
              site={site}
            />
          ) : null}
          <RenderBlocks
            blocks={renderedLayout}
            hotlines={hotlines}
            locale={locale}
            publicPathname={requestedPath}
            registeredOfficeAddress={
              settings?.registeredOfficeAddress ||
              (site.code === 'wings-go' ? WINGSGROUP_LEGAL_IDENTITY.registeredOffice : undefined)
            }
            siteCode={site.code}
            travelOfficeAddress={
              settings?.travelOfficeAddress ||
              (site.code === 'wings-go' ? WINGSGROUP_LEGAL_IDENTITY.travelOffice : undefined)
            }
            wingsGroupV3={site.code === 'wings-group'}
            wingsGroupLegalIdentity={settings?.wingsGroupV3?.legalIdentity}
            allowWingsGroupDevelopmentMedia={draft && useWingsGroupV3Surface}
            wingsGroupV3Home={useWingsGroupV3Home}
            wingsGroupV3Route={wingsGroupRoute?.archetype}
          />
          {useWingsGroupV3Surface ? <WingsGroupConsultationDialog hotlines={hotlines} /> : null}
          {!useWingsGroupV3Home && !useWingsGroupV3Surface ? (
            <RelatedPages locale={locale} pages={relatedPages} siteCode={site.code} />
          ) : null}
        </>
      )}
    </article>
  )
}

export const WINGSGO_CATALOG_FILTER_PARAMS = [
  'market',
  'departureMonth',
  'season',
  'durationMin',
  'durationMax',
  'priceMin',
  'priceMax',
  'sort',
  'cursor',
  'offset',
] as const

export const hasWingsGoCatalogFilterParams = (
  searchParams?: Record<string, string | string[] | undefined> | null,
): boolean => {
  if (!searchParams) return false
  return WINGSGO_CATALOG_FILTER_PARAMS.some((key) => {
    const value = searchParams[key]
    if (value === undefined || value === null || value === '') return false
    if (Array.isArray(value) && value.length === 0) return false
    return true
  })
}

export const WINGSGO_SCHEDULE_FILTER_PARAMS = [
  'market',
  'month',
  'airline',
  'status',
  'q',
  'sort',
  'view',
] as const

export const hasWingsGoScheduleFilterParams = (
  searchParams?: Record<string, string | string[] | undefined> | null,
): boolean => {
  if (!searchParams) return false
  return WINGSGO_SCHEDULE_FILTER_PARAMS.some((key) => {
    return (
      Object.prototype.hasOwnProperty.call(searchParams, key) &&
      searchParams[key] !== undefined
    )
  })
}

export async function generateCmsPageMetadataByPath({
  requestedPath,
  searchParams,
}: {
  requestedPath: string
  searchParams?: Record<string, string | string[] | undefined>
}): Promise<Metadata> {
  const locale = await getCurrentLocale()
  const site = await getCurrentSite()
  const sourcePath = getWingsGoSourcePath(site.code, requestedPath)
  const page = await queryPageByPath({
    locale,
    requestedPath: sourcePath,
  })
  const alternateLocales = page
    ? await queryPublishedPageLocalesByExactPath({
        requestedPath,
      })
    : []

  const settings = await getCurrentSiteSettings()
  const editorialArchiveOpenGraphMedia =
    page &&
    site.code === 'wings-group' &&
    settings?.wingsGroupV3?.enabled === true &&
    requestedPath === WINGSGROUP_EDITORIAL_ARCHIVE_PATH
      ? getWingsGroupEditorialArchiveOpenGraphMedia(
          await queryWingsGroupEditorialFallbackMedia({ locale: locale === 'en' ? 'en' : 'vi' }),
        )
      : null
  if (page && site.code === 'wing-side' && requestedPath.startsWith('/tour/')) {
    const cleanTitle = sanitizeWingSidePublicText(String(page.title || '')).replace(
      /\s+\d+\s+days?$/i,
      '',
    )
    const cleanDescription = sanitizeWingSidePublicText(String(page.meta?.description || ''))
    const boundedDescription =
      cleanDescription.length > 160
        ? `${cleanDescription.slice(0, 157).replace(/\s+\S*$/, '')}...`
        : cleanDescription

    return generateMeta({
      alternateLocales,
      doc: {
        ...page,
        meta: { ...page.meta, description: boundedDescription },
        title: `${cleanTitle} | WingSide`,
      },
      locale,
      path: requestedPath,
    })
  }

  const metadata = await generateMeta({
    alternateLocales,
    doc: editorialArchiveOpenGraphMedia
      ? {
          ...page,
          meta: { ...(page?.meta || {}), image: editorialArchiveOpenGraphMedia },
        }
      : page,
    locale,
    path: requestedPath,
  })

  if (
    page &&
    ('__wingsGroupPendingPolicy' in page ||
      isWingsGroupPendingPolicyRouteRenderable({
        locale,
        page,
        settings,
        siteCode: site.code,
      }))
  ) {
    return {
      ...metadata,
      robots: {
        follow: false,
        index: false,
      },
    }
  }

  if (
    site.code === 'wings-go' &&
    (requestedPath === '/' || requestedPath === '/tour') &&
    hasWingsGoCatalogFilterParams(searchParams)
  ) {
    return {
      ...metadata,
      robots: {
        ...(typeof metadata.robots === 'object' && metadata.robots !== null
          ? metadata.robots
          : {}),
        follow: true,
        index: false,
      },
    }
  }

  if (
    site.code === 'wings-go' &&
    (requestedPath === '/lich-khoi-hanh' || requestedPath === '/en/lich-khoi-hanh') &&
    hasWingsGoScheduleFilterParams(searchParams)
  ) {
    return {
      ...metadata,
      robots: {
        ...(typeof metadata.robots === 'object' && metadata.robots !== null
          ? metadata.robots
          : {}),
        follow: true,
        index: false,
      },
    }
  }

  return metadata
}

const resolveStructuredTourPage = async ({
  locale,
  requestedPath,
  searchParams,
  wrapperPageID,
}: {
  locale: SupportedLocaleCode
  requestedPath: string
  searchParams?: Record<string, string | string[] | undefined>
  wrapperPageID: number | string
}) => {
  const handoff = await getAuthorizedPreviewHandoff(['pages', 'tour-campaigns', 'tour-products'])
  const draft = handoff?.mode === 'draft'
  const segments = requestedPath.split('/').filter(Boolean)
  const site = await getCurrentSite()
  const settings = await getCurrentSiteSettings()
  const hotlines = resolveSiteHotlines(settings, site?.code)

  if (segments.length === 2 && segments[0] === 'tour' && segments[1]) {
    if (!isStructuredTourDetailEnabledSiteCode(site.code)) return null
    const payload = await getPayload({ config: configPromise })
    const structuredWrapper = await isStructuredTourWrapper({
      payload,
      locale,
      pageID: wrapperPageID,
      siteID: site.id,
    })
    if (!structuredWrapper) return null

    const tourData = await getResolvedTourDetailBySlug({
      draft,
      fallbackLocale: site.code === 'wing-side' ? false : undefined,
      locale,
      slug: segments[1],
    })

    if (!tourData) {
      notFound()
    }
    if (!hasMatchingWingSideTourWrapper(tourData.tour, wrapperPageID)) notFound()
    if (
      handoff?.collection === 'tour-products' &&
      String(handoff.documentID) !== String(tourData.tour.id)
    ) {
      notFound()
    }
    // Wingside: consultative hi-fi TourDetailPage (Open Design lock).
    // Keep wrapper-page gate so only linked TourProduct pages resolve.
    if (site.code === 'wing-side') {
      if (!hasMatchingWingSideTourWrapper(tourData.tour, wrapperPageID)) notFound()
      const enquiryContext = readSafeTourEnquiryContext(searchParams)
      const contactPage = await queryPageByPath({
        depth: 0,
        locale,
        requestedPath: '/contact-us',
      })
      let enquiryForm = (
        contactPage as {
          wingsSideHiFi?: { contact?: { form?: PayloadForm | number | string | null } }
        } | null
      )?.wingsSideHiFi?.contact?.form
      if (enquiryForm != null && typeof enquiryForm !== 'object') {
        const payload = await getPayload({ config: configPromise })
        enquiryForm = await payload.findByID({
          collection: 'forms',
          depth: 2,
          id: enquiryForm,
          overrideAccess: draft,
        })
      }
      return (
        <TourDetailPage
          data={tourData}
          initialRenderTime={Date.now()}
          discoveryContext={
            enquiryContext.discovery ? { discovery: enquiryContext.discovery } : undefined
          }
          enquiryForm={
            enquiryForm && typeof enquiryForm === 'object'
              ? (enquiryForm as unknown as FormType)
              : null
          }
          locale={locale}
          presentation="consultative"
          siteCode={site.code}
        />
      )
    }

    const videoLookup = !draft && locale === 'vi' && site.code === 'wings-go' && process.env.E13_VIDEO_ENABLED === '1'
      ? new URLSearchParams({
          tour: String(tourData.tour.id),
          variant: relationKey(tourData.tour.variantMeta) || 'base',
          digest: videoSnapshot(tourData.tour, String(site.id), false).digest,
        }).toString()
      : null
    return (
      <>
      <TourDetailPage
        data={tourData}
        initialRenderTime={Date.now()}
        hotlines={hotlines}
        locale={getCopyLocale(locale)}
        presentation="retail"
        siteCode={site?.code}
      />
      {videoLookup && <Playback lookup={videoLookup} />}
      </>
    )
  }

  if (!isRetailTourEnabledSiteCode(site.code)) return null

  const copyLocale = getCopyLocale(locale)

  if (segments[0] === 'lich-khoi-hanh') {
    const isWingsGo = site.code === 'wings-go'
    const scheduleSnapshot = isWingsGo
      ? await getWingsGoScheduleSnapshot({
          draft,
          locale: (copyLocale === 'en' ? 'en' : 'vi') as SupportedLocaleCode,
          searchParams,
        })
      : null

    const schedule = isWingsGo
      ? null
      : await getResolvedScheduleData({
          draft,
          locale,
        })

    return (
      <TourSchedulePage
        hotlines={hotlines}
        locale={copyLocale}
        schedule={schedule}
        snapshot={scheduleSnapshot}
      />
    )
  }

  if (segments[0] === 'thi-truong' && segments[1]) {
    const marketData = await getToursByMarketRoute({
      draft,
      locale,
      marketRouteSlug: segments[1],
    })

    if (!marketData) {
      return null
    }

    return (
      <TourMarketPage
        departures={marketData.departures}
        locale={copyLocale}
        marketKey={marketData.marketKey}
        tours={marketData.tours}
      />
    )
  }

  if (segments[0] === 'campaign' && segments[1]) {
    const campaignData = await getTourCampaignBySlug({
      draft,
      locale,
      slug: segments[1],
    })

    if (!campaignData) {
      return null
    }
    if (
      handoff?.collection === 'tour-campaigns' &&
      String(handoff.documentID) !== String(campaignData.campaign.id)
    ) {
      notFound()
    }

    return (
      <TourCampaignPage
        campaign={campaignData.campaign}
        departures={campaignData.departures}
        locale={copyLocale}
      />
    )
  }

  return null
}
