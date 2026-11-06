import configPromise from '@payload-config'
import { getPayload, type Where } from 'payload'

import { appendSiteWhere, getCurrentSite } from '@/utilities/siteContext'
import type { SupportedLocaleCode } from '@/utilities/sitePaths'
import type { DepartureCardViewModel } from './types'
import { normalizeDepartureCard } from './queries'
import { toBusinessCalendarDay } from './businessCalendar'
import { isCalendarConfirmed, type HomepageDeparturePolicy } from './homepageDeparturePolicy'

export const getHomepageDepartureCandidates = async ({
  locale,
  policy,
  now,
}: {
  locale: SupportedLocaleCode
  policy: HomepageDeparturePolicy
  now?: Date | string
}): Promise<DepartureCardViewModel[]> => {
  const site = await getCurrentSite()
  if (!site || site.code !== 'wings-go') {
    return []
  }

  if (
    !policy ||
    !Array.isArray(policy.routes) ||
    !Array.isArray(policy.calendars) ||
    policy.routes.length === 0
  ) {
    return []
  }

  const effectiveNowDate =
    now instanceof Date ? now : typeof now === 'string' ? new Date(now) : new Date()

  const todayCivilDay = toBusinessCalendarDay(effectiveNowDate)
  if (!todayCivilDay) {
    return []
  }

  const currentYear = Number(todayCivilDay.slice(0, 4))

  const confirmedCalendars = policy.calendars.filter((cal) =>
    isCalendarConfirmed(cal, effectiveNowDate),
  )

  const confirmedYears = confirmedCalendars.map((c) => c.year)
  if (confirmedYears.length === 0 || !confirmedYears.includes(currentYear)) {
    return []
  }

  const maxYear = Math.max(...confirmedYears)

  const markets = Array.from(new Set(policy.routes.flatMap((r) => r.markets).filter(Boolean)))
  const explicitProductIDs = Array.from(
    new Set(
      policy.routes
        .flatMap((r) => r.tourProductIDs)
        .filter((id) => id !== null && id !== undefined),
    ),
  )

  if (markets.length === 0 && explicitProductIDs.length === 0) {
    return []
  }

  let targetCondition: Where
  if (markets.length > 0 && explicitProductIDs.length > 0) {
    targetCondition = {
      or: [{ 'tourProduct.market': { in: markets } }, { tourProduct: { in: explicitProductIDs } }],
    }
  } else if (markets.length > 0) {
    targetCondition = { 'tourProduct.market': { in: markets } }
  } else {
    targetCondition = { tourProduct: { in: explicitProductIDs } }
  }

  const where = await appendSiteWhere({
    and: [
      { _status: { equals: 'published' } },
      {
        departureDate: {
          greater_than_equal: `${todayCivilDay}T00:00:00+07:00`,
          less_than_equal: `${maxYear}-12-31T23:59:59+07:00`,
        },
      },
      targetCondition,
      { 'tourProduct._status': { equals: 'published' } },
      { 'tourProduct.site': { equals: site.id } },
    ],
  })

  const payload = await getPayload({ config: configPromise })
  const allDocs: Array<Record<string, unknown>> = []
  let page = 1
  let hasMore = true

  while (hasMore) {
    const res = await payload.find({
      collection: 'tour-departures' as never,
      depth: 2,
      draft: false,
      fallbackLocale: false,
      limit: 200,
      locale,
      overrideAccess: false,
      page,
      pagination: true,
      populate: {
        'tour-products': {
          _status: true,
          durationDays: true,
          durationNights: true,
          heroMedia: true,
          itineraryPdf: true,
          market: true,
          site: true,
          slug: true,
          summary: true,
          title: true,
          wrapperPage: true,
        },
      },
      sort: 'departureDate,id',
      where,
    })

    if (Array.isArray(res.docs)) {
      allDocs.push(...res.docs)
    }

    if (res.hasNextPage && res.nextPage) {
      page = res.nextPage
    } else {
      hasMore = false
    }
  }

  const validDocs = allDocs.filter((doc) => {
    if (doc._status !== 'published') return false

    const depSite = doc.site
    const depSiteID =
      depSite && typeof depSite === 'object' && 'id' in depSite
        ? (depSite as { id: unknown }).id
        : depSite
    if (String(depSiteID) !== String(site.id)) return false

    const prod = doc.tourProduct
    if (!prod || typeof prod !== 'object') return false
    if ((prod as { _status?: unknown })._status !== 'published') return false

    const prodSite = (prod as { site?: unknown }).site
    const prodSiteID =
      prodSite && typeof prodSite === 'object' && 'id' in prodSite
        ? (prodSite as { id: unknown }).id
        : prodSite
    if (String(prodSiteID) !== String(site.id)) return false
    if (locale === 'en') {
      const title = (prod as { title?: unknown }).title
      if (typeof title !== 'string' || !title.trim()) return false
    }

    return true
  })

  const isBlank = (val: unknown): boolean => typeof val !== 'string' || !val.trim()

  if (locale === 'en' && validDocs.length > 0) {
    const docsNeedingFallback = validDocs.filter((doc) => {
      return isBlank(doc.airline) || isBlank(doc.departureCity)
    })

    const missingIds = docsNeedingFallback.map((doc) => doc.id)
    for (let offset = 0; offset < missingIds.length; offset += 200) {
      const batchIds = missingIds.slice(offset, offset + 200)
      const viRes = await payload.find({
        collection: 'tour-departures' as never,
        depth: 2,
        draft: false,
        fallbackLocale: false,
        limit: 200,
        locale: 'vi',
        overrideAccess: false,
        pagination: false,
        populate: {
          'tour-products': {
            _status: true,
            durationDays: true,
            durationNights: true,
            heroMedia: true,
            itineraryPdf: true,
            market: true,
            site: true,
            slug: true,
            summary: true,
            title: true,
          },
        },
        where: {
          and: [where, { id: { in: batchIds } }],
        },
      })

      const viDocsById = new Map<string, Record<string, unknown>>()
      for (const viDoc of (viRes.docs || []) as Array<Record<string, unknown>>) {
        viDocsById.set(String(viDoc.id), viDoc)
      }

      for (const doc of docsNeedingFallback) {
        const viDoc = viDocsById.get(String(doc.id))
        if (!viDoc) continue

        // Validate fallback relationship/site/published
        if (viDoc._status !== 'published') continue

        const viDepSite = viDoc.site
        const viDepSiteID =
          viDepSite && typeof viDepSite === 'object' && 'id' in viDepSite
            ? (viDepSite as { id: unknown }).id
            : viDepSite
        if (String(viDepSiteID) !== String(site.id)) continue

        const viProd = viDoc.tourProduct as Record<string, unknown> | null
        if (!viProd || typeof viProd !== 'object') continue
        if (viProd._status !== 'published') continue

        const viProdSite = viProd.site
        const viProdSiteID =
          viProdSite && typeof viProdSite === 'object' && 'id' in viProdSite
            ? (viProdSite as { id: unknown }).id
            : viProdSite
        if (String(viProdSiteID) !== String(site.id)) continue

        // Validate same product identity
        const enProd = doc.tourProduct as Record<string, unknown>
        const enProdID =
          enProd && typeof enProd === 'object' && 'id' in enProd
            ? (enProd as { id: unknown }).id
            : enProd
        const viProdID =
          viProd && typeof viProd === 'object' && 'id' in viProd
            ? (viProd as { id: unknown }).id
            : viProd
        if (String(viProdID) !== String(enProdID)) continue

        // Only factual departure fields may fall back to Vietnamese.
        if (isBlank(doc.airline) && !isBlank(viDoc.airline)) {
          doc.airline = viDoc.airline
        }
        if (isBlank(doc.departureCity) && !isBlank(viDoc.departureCity)) {
          doc.departureCity = viDoc.departureCity
        }
      }
    }
  }

  let publicDocs = validDocs
  if (locale === 'en' && validDocs.length > 0) {
    const wrapperIDs = Array.from(
      new Set(
        validDocs.flatMap((doc) => {
          const product = doc.tourProduct as Record<string, unknown>
          const wrapper = product.wrapperPage
          const id =
            wrapper && typeof wrapper === 'object' && 'id' in wrapper ? wrapper.id : wrapper
          return typeof id === 'number' || typeof id === 'string' ? [id] : []
        }),
      ),
    )
    const wrappers = new Map<string, Record<string, unknown>>()
    for (let offset = 0; offset < wrapperIDs.length; offset += 200) {
      const result = await payload.find({
        collection: 'pages',
        depth: 0,
        draft: false,
        fallbackLocale: false,
        limit: 200,
        locale: 'en',
        overrideAccess: false,
        pagination: false,
        select: { _status: true, pathname: true, site: true, title: true },
        where: {
          and: [
            { id: { in: wrapperIDs.slice(offset, offset + 200) } },
            { site: { equals: site.id } },
            { _status: { equals: 'published' } },
          ],
        },
      })
      for (const wrapper of result.docs) wrappers.set(String(wrapper.id), wrapper)
    }
    publicDocs = validDocs.filter((doc) => {
      const product = doc.tourProduct as Record<string, unknown>
      const relation = product.wrapperPage
      const id =
        relation && typeof relation === 'object' && 'id' in relation ? relation.id : relation
      const wrapper = wrappers.get(String(id))
      const wrapperSite = wrapper?.site
      const wrapperSiteID =
        wrapperSite && typeof wrapperSite === 'object' && 'id' in wrapperSite
          ? wrapperSite.id
          : wrapperSite
      return Boolean(
        wrapper &&
        !isBlank(wrapper.title) &&
        wrapper._status === 'published' &&
        String(wrapperSiteID) === String(site.id) &&
        wrapper.pathname === `/tour/${product.slug}`,
      )
    })
  }

  return publicDocs.map((doc) => normalizeDepartureCard(doc, false, effectiveNowDate, locale))
}
