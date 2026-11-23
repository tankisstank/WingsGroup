import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { getCurrentLocale, getCurrentSite } from '@/utilities/siteContext'
import { parseLeadContext } from '@/lead-capture/validation'
import { DepartureSoldOutError, resolveDepartureLeadContext } from '@/lead-capture/departureLeadContext'
import { getWingsGoHoldForm, isWingsGoContactConsent, resolveWingsGoContactForm } from '@/lead-capture/wingsGoContactForm'
import { readSafeTourEnquiryContext } from '@/tours/enquiryContext'

const respond = (body: unknown, status = 200) =>
  Response.json(body, { headers: { 'Cache-Control': 'no-store' }, status })

export async function GET(request: Request): Promise<Response> {
  const site = await getCurrentSite()
  if (site.code !== 'wings-go') return respond({ error: 'Not found.' }, 404)
  const requestedLocale = new URL(request.url).searchParams.get('locale')
  if (requestedLocale && requestedLocale !== 'en' && requestedLocale !== 'vi') {
    return respond({ error: 'Invalid locale.' }, 400)
  }
  const locale: 'en' | 'vi' =
    requestedLocale === 'en'
      ? 'en'
      : requestedLocale === 'vi'
        ? 'vi'
        : (await getCurrentLocale()) === 'en'
          ? 'en'
          : 'vi'
  try {
    const payload = await getPayload({ config: configPromise })
    const form = await resolveWingsGoContactForm({ locale, payload, siteID: site.id })
    if (!form) return respond({ error: 'Contact form unavailable.' }, 503)
    const enquiry = readSafeTourEnquiryContext(new URL(request.url).searchParams)
    const { tourTitle: _untrustedTitle, ...inputContext } = enquiry
    const context = await resolveDepartureLeadContext({
      context: parseLeadContext(inputContext),
      payload,
      siteID: site.id,
      reportSoldOut: true,
    })
    if (context === null) return respond({ error: 'Invalid tour or departure.' }, 400)
    const tour = context?.tourId
      ? await payload.findByID({
          collection: 'tour-products',
          depth: 0,
          draft: false,
          id: context.tourId,
          locale,
          overrideAccess: true,
        })
      : null
    const requestForm = context?.intent === 'hold-seat' ? getWingsGoHoldForm(form) : form
    const fieldNames = new Set(
      requestForm.fields?.flatMap((field) => ('name' in field ? [field.name] : [])),
    )
    if (!fieldNames.has('phone') || (!fieldNames.has('full-name') && !fieldNames.has('name'))) {
      return respond({ error: 'Contact form unavailable.' }, 503)
    }
    return respond({
      context: { ...context, tourTitle: tour?.title },
      // Delivery recipients and other private CMS settings never leave the server.
      form: {
        id: form.id,
        confirmationType: 'message',
        fields: requestForm.fields?.filter((field) => !isWingsGoContactConsent(field)),
        submitButtonLabel: form.submitButtonLabel,
        title: form.title,
      },
    })
  } catch (error) {
    if (error instanceof DepartureSoldOutError) {
      return respond({ code: 'departure_sold_out', context: error.context }, 409)
    }
    return respond({ error: 'Contact form unavailable.' }, 503)
  }
}
