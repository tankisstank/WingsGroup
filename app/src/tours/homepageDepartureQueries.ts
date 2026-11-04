import configPromise from '@payload-config'
import { getPayload, type Where } from 'payload'

import { appendSiteWhere, getCurrentSite } from '@/utilities/siteContext'
import type { SupportedLocaleCode } from '@/utilities/sitePaths'
import type { DepartureCardViewModel } from './types'
import { normalizeDepartureCard } from './queries'
import { toBusinessCalendarDay } from './businessCalendar'
import {
  isCalendarConfirmed,
  type HomepageDeparturePolicy,
} from './homepageDeparturePolicy'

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
    now instanceof Date
      ? now
      : typeof now === 'string'
        ? new Date(now)
        : new Date()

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

  const markets = Array.from(
    new Set(policy.routes.flatMap((r) => r.markets).filter(Boolean)),
  )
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
      or: [
        { 'tourProduct.market': { in: markets } },
        { tourProduct: { in: explicitProductIDs } },
      ],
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

    return true
  })

  return validDocs.map((doc) =>
    normalizeDepartureCard(doc, false, effectiveNowDate, locale),
  )
}
