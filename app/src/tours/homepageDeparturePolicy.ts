import { toBusinessCalendarDay } from './businessCalendar'
import type { DepartureCardViewModel } from './types'
import { isDeparturePublishable } from './utils'
import {
  canonicalTourProductID,
  countHomepageWorkingDays,
  isCalendarConfirmed,
  isStrictDateValid,
  isValidHttpUrl,
  isValidStrictConfirmationTimestamp,
  isValidStrictDateParts,
  MAX_CALENDARS,
  MAX_HOLIDAYS_PER_YEAR,
  MAX_KEY_LENGTH,
  MAX_MARKETS_PER_ROUTE,
  MAX_PRODUCTS_PER_ROUTE,
  MAX_ROUTES,
  MAX_STRING_LENGTH,
  MAX_THRESHOLD_DAYS,
  parseStrictDateOnlyString,
  validateDateStringComponent,
  type HomepageHolidayCalendar,
} from './homepageDepartureCalendar'

export {
  canonicalTourProductID,
  countHomepageWorkingDays,
  isCalendarConfirmed,
  isStrictDateValid,
  isValidHttpUrl,
  isValidStrictConfirmationTimestamp,
  isValidStrictDateParts,
  parseStrictDateOnlyString,
  validateDateStringComponent,
  type HomepageHolidayCalendar,
}

export type HomepageDepartureRoute = {
  key: string
  labelVi: string
  labelEn: string
  minimumWorkingDays: number
  markets: string[]
  tourProductIDs: (number | string)[]
}

export type HomepageDeparturePolicy = {
  version: 1
  routes: HomepageDepartureRoute[]
  calendars: HomepageHolidayCalendar[]
}

export type HomepageDepartureSelectionReason =
  | 'selected'
  | 'no-eligible-departure'
  | 'calendar-unconfirmed'

export type HomepageDepartureSelectionResult = {
  route: HomepageDepartureRoute
  departure: DepartureCardViewModel | null
  reason: HomepageDepartureSelectionReason
}

export const defaultHomepageDeparturePolicy: HomepageDeparturePolicy = {
  version: 1,
  routes: [
    {
      key: 'korea',
      labelVi: 'Hàn Quốc',
      labelEn: 'Korea',
      minimumWorkingDays: 14,
      markets: ['korea'],
      tourProductIDs: [],
    },
    {
      key: 'japan',
      labelVi: 'Nhật Bản',
      labelEn: 'Japan',
      minimumWorkingDays: 14,
      markets: ['japan'],
      tourProductIDs: [],
    },
    {
      key: 'china',
      labelVi: 'Trung Quốc',
      labelEn: 'China',
      minimumWorkingDays: 14,
      markets: ['china'],
      tourProductIDs: [],
    },
    {
      key: 'thailand',
      labelVi: 'Thái Lan',
      labelEn: 'Thailand',
      minimumWorkingDays: 7,
      markets: ['thailand'],
      tourProductIDs: [],
    },
    {
      key: 'malaysia-singapore',
      labelVi: 'Malaysia - Singapore',
      labelEn: 'Malaysia - Singapore',
      minimumWorkingDays: 7,
      markets: [],
      tourProductIDs: [],
    },
  ],
  calendars: [],
}

export const parseHomepageDeparturePolicy = (
  value: unknown,
): HomepageDeparturePolicy | null => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const obj = value as Record<string, unknown>
  if (obj.version !== 1) return null
  if (!Array.isArray(obj.routes) || !Array.isArray(obj.calendars)) return null
  if (obj.routes.length > MAX_ROUTES || obj.calendars.length > MAX_CALENDARS) return null

  const routeKeys = new Set<string>()
  const assignedMarkets = new Set<string>()
  const assignedProductIDs = new Set<string>()
  const parsedRoutes: HomepageDepartureRoute[] = []

  for (const rawRoute of obj.routes) {
    if (!rawRoute || typeof rawRoute !== 'object' || Array.isArray(rawRoute)) return null
    const route = rawRoute as Record<string, unknown>

    if (
      typeof route.key !== 'string' ||
      route.key.trim().length > MAX_KEY_LENGTH ||
      !/^[a-z0-9][a-z0-9._-]*$/i.test(route.key.trim())
    ) {
      return null
    }
    const key = route.key.trim()
    if (routeKeys.has(key)) return null
    routeKeys.add(key)

    if (
      typeof route.labelVi !== 'string' ||
      !route.labelVi.trim() ||
      route.labelVi.trim().length > MAX_STRING_LENGTH
    ) {
      return null
    }
    if (
      typeof route.labelEn !== 'string' ||
      !route.labelEn.trim() ||
      route.labelEn.trim().length > MAX_STRING_LENGTH
    ) {
      return null
    }

    if (
      typeof route.minimumWorkingDays !== 'number' ||
      !Number.isInteger(route.minimumWorkingDays) ||
      route.minimumWorkingDays < 0 ||
      route.minimumWorkingDays > MAX_THRESHOLD_DAYS
    ) {
      return null
    }

    if (!Array.isArray(route.markets) || route.markets.length > MAX_MARKETS_PER_ROUTE) {
      return null
    }
    const markets: string[] = []
    for (const m of route.markets) {
      if (typeof m !== 'string' || !m.trim() || m.trim().length > MAX_KEY_LENGTH) return null
      const marketKey = m.trim()
      if (assignedMarkets.has(marketKey)) return null
      assignedMarkets.add(marketKey)
      markets.push(marketKey)
    }

    if (
      !Array.isArray(route.tourProductIDs) ||
      route.tourProductIDs.length > MAX_PRODUCTS_PER_ROUTE
    ) {
      return null
    }
    const tourProductIDs: Array<number | string> = []
    for (const pid of route.tourProductIDs) {
      if (typeof pid !== 'number' && typeof pid !== 'string') return null
      const canonicalID = canonicalTourProductID(pid)
      if (canonicalID === null) return null
      if (assignedProductIDs.has(canonicalID)) return null
      assignedProductIDs.add(canonicalID)
      tourProductIDs.push(typeof pid === 'number' ? pid : canonicalID)
    }

    parsedRoutes.push({
      key,
      labelVi: route.labelVi.trim(),
      labelEn: route.labelEn.trim(),
      minimumWorkingDays: route.minimumWorkingDays,
      markets,
      tourProductIDs,
    })
  }

  const calendarYears = new Set<number>()
  const parsedCalendars: HomepageHolidayCalendar[] = []

  for (const rawCal of obj.calendars) {
    if (!rawCal || typeof rawCal !== 'object' || Array.isArray(rawCal)) return null
    const cal = rawCal as Record<string, unknown>

    if (
      typeof cal.year !== 'number' ||
      !Number.isInteger(cal.year) ||
      cal.year < 2000 ||
      cal.year > 2100
    ) {
      return null
    }
    if (calendarYears.has(cal.year)) return null
    calendarYears.add(cal.year)

    if (
      typeof cal.sourceUrl !== 'string' ||
      typeof cal.preparedBy !== 'string' ||
      typeof cal.confirmedBy !== 'string' ||
      typeof cal.confirmedAt !== 'string'
    ) {
      return null
    }

    if (cal.preparedBy.trim().length > MAX_STRING_LENGTH) return null
    if (cal.confirmedBy.trim().length > MAX_STRING_LENGTH) return null

    if (cal.sourceUrl.trim()) {
      if (!isValidHttpUrl(cal.sourceUrl.trim())) return null
    }

    if (cal.confirmedAt.trim()) {
      if (!isValidStrictConfirmationTimestamp(cal.confirmedAt)) return null
    }

    if (
      !Array.isArray(cal.holidays) ||
      !Array.isArray(cal.substituteHolidays) ||
      cal.holidays.length > MAX_HOLIDAYS_PER_YEAR ||
      cal.substituteHolidays.length > MAX_HOLIDAYS_PER_YEAR
    ) {
      return null
    }

    const holidays: string[] = []
    for (const h of cal.holidays) {
      if (typeof h !== 'string') return null
      const parts = parseStrictDateOnlyString(h)
      if (!parts || parts.year !== cal.year) return null
      holidays.push(h)
    }

    const substituteHolidays: string[] = []
    for (const s of cal.substituteHolidays) {
      if (typeof s !== 'string') return null
      const parts = parseStrictDateOnlyString(s)
      if (!parts || parts.year !== cal.year) return null
      substituteHolidays.push(s)
    }

    parsedCalendars.push({
      year: cal.year,
      holidays,
      substituteHolidays,
      sourceUrl: cal.sourceUrl,
      preparedBy: cal.preparedBy,
      confirmedBy: cal.confirmedBy,
      confirmedAt: cal.confirmedAt,
    })
  }

  return {
    version: 1,
    routes: parsedRoutes,
    calendars: parsedCalendars,
  }
}

export const selectHomepageDepartures = ({
  departures,
  policy,
  now,
}: {
  departures: DepartureCardViewModel[]
  policy: HomepageDeparturePolicy
  now?: unknown
}): HomepageDepartureSelectionResult[] => {
  if (!policy || !Array.isArray(policy.routes)) return []

  const assignedProductMap = new Map<string, string>()
  for (const route of policy.routes) {
    for (const pid of route.tourProductIDs) {
      const cid = canonicalTourProductID(pid)
      if (cid !== null) {
        assignedProductMap.set(cid, route.key)
      }
    }
  }

  const effectiveNow = now ?? new Date()
  const results: HomepageDepartureSelectionResult[] = []

  const currentYear = Number(toBusinessCalendarDay(effectiveNow)?.slice(0, 4))
  const currentCalendarConfirmed = policy.calendars.some((calendar) =>
    calendar.year === currentYear && isCalendarConfirmed(calendar, effectiveNow),
  )
  if (!currentCalendarConfirmed) {
    return policy.routes.map((route) => ({
      route,
      departure: null,
      reason: 'calendar-unconfirmed' as const,
    }))
  }

  // Memoize counts by civil target day within selector evaluation
  const dayCountCache = new Map<string, number | null>()
  const getWorkingDaysForDate = (departureDate: unknown): number | null => {
    const depDay = toBusinessCalendarDay(departureDate)
    if (!depDay) return null
    if (dayCountCache.has(depDay)) {
      return dayCountCache.get(depDay)!
    }
    const count = countHomepageWorkingDays(effectiveNow, departureDate, policy.calendars)
    dayCountCache.set(depDay, count)
    return count
  }

  for (const route of policy.routes) {
    let candidates: DepartureCardViewModel[] = []
    for (const dep of departures) {
      const prod = dep.tourProduct
      const prodId =
        prod && typeof prod === 'object' && 'id' in prod
          ? (prod as { id: unknown }).id
          : prod
      const cid = canonicalTourProductID(prodId)
      const market =
        prod && typeof prod === 'object' && 'market' in prod
          ? (prod as { market: unknown }).market
          : dep.market

      if (cid !== null && assignedProductMap.has(cid)) {
        if (assignedProductMap.get(cid) === route.key) {
          candidates.push(dep)
        }
      } else if (
        typeof market === 'string' &&
        route.markets.includes(market)
      ) {
        candidates.push(dep)
      }
    }

    candidates = candidates.filter((dep) => isDeparturePublishable(dep))

    if (candidates.length === 0) {
      results.push({ route, departure: null, reason: 'no-eligible-departure' })
      continue
    }

    let hasUnconfirmedCalendarCandidate = false
    const eligible: DepartureCardViewModel[] = []

    for (const dep of candidates) {
      const days = getWorkingDaysForDate(dep.departureDate)
      if (days !== null) {
        if (days >= route.minimumWorkingDays) {
          eligible.push(dep)
        }
      } else {
        const depDay = toBusinessCalendarDay(dep.departureDate)
        const nowDay = toBusinessCalendarDay(effectiveNow)
        if (
          depDay &&
          nowDay &&
          depDay > nowDay &&
          isStrictDateValid(dep.departureDate)
        ) {
          hasUnconfirmedCalendarCandidate = true
        }
      }
    }

    if (eligible.length > 0) {
      eligible.sort((a, b) => {
        const featA = a.isFeatured ? 1 : 0
        const featB = b.isFeatured ? 1 : 0
        if (featB !== featA) return featB - featA

        const dayA = toBusinessCalendarDay(a.departureDate) || ''
        const dayB = toBusinessCalendarDay(b.departureDate) || ''
        const dayCmp = dayA.localeCompare(dayB)
        if (dayCmp !== 0) return dayCmp

        return String(a.id ?? '').localeCompare(String(b.id ?? ''))
      })

      results.push({ route, departure: eligible[0], reason: 'selected' })
    } else if (hasUnconfirmedCalendarCandidate) {
      results.push({ route, departure: null, reason: 'calendar-unconfirmed' })
    } else {
      results.push({ route, departure: null, reason: 'no-eligible-departure' })
    }
  }

  return results
}
