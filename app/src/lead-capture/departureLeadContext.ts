import type { getPayload } from 'payload'
import { toBusinessCalendarDay } from '@/tours/businessCalendar'
import { isDepartureVerificationCurrent } from '@/tours/departureCommerce'
import { canHoldSeat } from '@/tours/utils'
import type { parseLeadRequest } from './validation'
import type { LeadSubmissionContext } from './types'

export class DepartureSoldOutError extends Error {
  constructor(public readonly context: LeadSubmissionContext & { tourTitle: string }) {
    super('This departure is sold out.')
  }
}

type PayloadClient = Awaited<ReturnType<typeof getPayload>>

const relationID = (value: unknown): number | string | null => {
  if (typeof value === 'number' || typeof value === 'string') return value
  if (!value || typeof value !== 'object' || !('id' in value)) return null
  const id = (value as { id?: unknown }).id
  return typeof id === 'number' || typeof id === 'string' ? id : null
}

export const resolveDepartureLeadContext = async ({
  context,
  payload,
  siteID,
  reportSoldOut = false,
}: {
  context: ReturnType<typeof parseLeadRequest>['context']
  payload: PayloadClient
  siteID: number | string
  reportSoldOut?: boolean
}) => {
  if (!context) return undefined
  try {
    if (!context.departureId) {
      if (context.departureDate || context.intent === 'hold-seat') return null
      if (!context.tourId && !context.tourSlug) return context
      const tours = await payload.find({
        collection: 'tour-products',
        depth: 0,
        draft: false,
        limit: 1,
        overrideAccess: true,
        where: {
          and: [
            { site: { equals: siteID } },
            { _status: { equals: 'published' } },
            ...(context.tourId ? [{ id: { equals: context.tourId } }] : []),
            ...(context.tourSlug ? [{ slug: { equals: context.tourSlug } }] : []),
          ],
        },
      })
      const tour = tours.docs[0]
      if (
        !tour ||
        String(relationID(tour.site)) !== String(siteID) ||
        tour._status !== 'published'
      ) {
        return null
      }
      return { ...context, tourId: String(tour.id), tourSlug: tour.slug }
    }

    const departure = await payload.findByID({
      collection: 'tour-departures',
      depth: 0,
      id: context.departureId,
      overrideAccess: true,
    })
    if (!departure || String(relationID(departure.site)) !== String(siteID)) return null
    if (departure._status !== 'published') return null
    const tourID = relationID(departure.tourProduct)
    if (tourID === null) return null
    const tour = await payload.findByID({
      collection: 'tour-products',
      depth: 0,
      draft: false,
      id: tourID,
      overrideAccess: true,
    })
    if (!tour || String(relationID(tour.site)) !== String(siteID) || tour._status !== 'published') {
      return null
    }

    // US-093 D6:
    // 1. Calculate Vietnam business day from departureDate
    const vnDay = toBusinessCalendarDay(departure.departureDate)
    if (!vnDay || !/^\d{4}-\d{2}-\d{2}$/.test(vnDay)) {
      return null
    }

    // 2. Calculate legacy UTC date string
    const oldUtcDay = String(departure.departureDate || '').slice(0, 10)

    // 3. If context.departureDate is provided, it must match either vnDay or oldUtcDay
    if (
      (context.departureDate &&
        context.departureDate !== vnDay &&
        context.departureDate !== oldUtcDay) ||
      (context.tourId && context.tourId !== String(tour.id)) ||
      (context.tourSlug && context.tourSlug !== tour.slug)
    ) {
      return null
    }

    // 4. Stored departureDate is always the Vietnam calendar day
    const verifiedContext = {
      departureDate: vnDay,
      departureId: String(departure.id),
      discovery: context.discovery,
      guests: context.guests,
      intent: context.intent,
      source: context.source,
      tourId: String(tour.id),
      tourSlug: tour.slug || undefined,
    }
    if (context.intent === 'hold-seat' && !canHoldSeat({
      ...departure, commerceVerified: isDepartureVerificationCurrent(departure),
    })) {
      if (reportSoldOut && departure.availabilityStatus === 'sold-out') {
        throw new DepartureSoldOutError({ ...verifiedContext, tourTitle: tour.title })
      }
      return null
    }
    return verifiedContext
  } catch (error) {
    if (error instanceof DepartureSoldOutError) throw error
    return null
  }
}
