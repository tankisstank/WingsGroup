import { createHash } from 'node:crypto'
import type { Payload } from 'payload'
import type { LeadSubmissionRequest } from './types'
import { createLeadRedisStore, getLeadIdempotencyKey } from './redis'

export const hasInvalidHoldFields = (input: LeadSubmissionRequest): boolean => {
  const value = (name: string) => input.submissionData.find((field) => field.field === name)?.value
  const name = String(value('full-name') ?? value('name') ?? '').trim()
  const phone = String(value('phone') ?? '').trim()
  const guests = Number(value('guests'))
  return !name || !/^0\d{9}$/.test(phone) || !Number.isInteger(guests) || guests < 1 || guests > 99
}

export const readHoldRequestStatus = async ({ payload, input, siteID, ip, locale }: {
  payload: Payload
  input: LeadSubmissionRequest
  siteID: number | string
  ip: string
  locale: 'vi' | 'en'
}) => {
  // Existing public-lead quota, isolated from submission counters; never enqueue.
  const rate = await createLeadRedisStore().checkIPRateLimit({ ip: `hold-status:${ip}` })
  if (!rate.allowed) return Response.json({ status: 'unknown' }, { status: 429, headers: { 'Cache-Control': 'no-store' } })
  const key = createHash('sha256').update(getLeadIdempotencyKey(input, siteID, input.formId)).digest('hex')
  const result = await payload.find({
    collection: 'form-submissions', depth: 0, limit: 1, overrideAccess: true,
    pagination: false,
    select: { enquiryContext: true, submissionData: true },
    where: { and: [
      { idempotencyKey: { equals: key } }, { site: { equals: siteID } }, { form: { equals: input.formId } },
    ] },
  })
  const saved = result.docs[0]
  // Only fixed invalid input proves rejection; a valid missing key may be in flight.
  if (!saved && hasInvalidHoldFields(input)) {
    return Response.json({ status: 'not_saved', code: 'invalid_hold_fields' }, { headers: { 'Cache-Control': 'no-store' } })
  }
  const context = saved?.enquiryContext
  const unknown = () => Response.json({ status: 'unknown' }, { headers: { 'Cache-Control': 'no-store' } })
  if (!saved || context?.intent !== 'hold-seat' || !context.tourId || !context.departureId || !context.departureDate) return unknown()
  const guests = Number(saved.submissionData?.find(({ field }) => field === 'guests')?.value)
  const phone = saved.submissionData?.find(({ field }) => field === 'phone')?.value || ''
  if (!Number.isInteger(guests) || guests < 1 || guests > 99 || !/^0\d{9}$/.test(phone)) return unknown()
  const tour = await payload.findByID({
    collection: 'tour-products', id: context.tourId, depth: 0, draft: false, locale, overrideAccess: true,
  }).catch(() => null)
  const tourSite = typeof tour?.site === 'object' ? tour.site?.id : tour?.site
  // A later unpublish does not erase saved evidence or expose private new copy.
  const title = tour?._status === 'published' && String(tourSite) === String(siteID)
    ? tour.title : context.tourSlug || ''
  return Response.json({ status: 'saved', receipt: {
    departureDate: context.departureDate, departureId: context.departureId,
    guests, phoneMasked: `${phone.slice(0, 3)} ••• ${phone.slice(-3)}`,
    tourId: context.tourId, tourTitle: title,
  } }, { headers: { 'Cache-Control': 'no-store' } })
}
