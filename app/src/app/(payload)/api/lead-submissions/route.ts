import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { PayloadRequest } from 'payload'
import { appendFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'

import type { Form } from '@/payload-types'
import { createLeadRedisStore, getClientIP, getLeadIdempotencyKey } from '@/lead-capture/redis'
import {
  parseLeadRequest,
  LeadValidationError,
  MAX_LEAD_BODY_BYTES,
  validateFieldsForForm,
} from '@/lead-capture/validation'
import { verifyTurnstile } from '@/lead-capture/turnstile'
import {
  getWingsGroupRetentionUntil,
  normalizeTrustedLeadSourcePath,
  resolveTrustedLeadSourcePath,
  resolveWingsGroupLeadGovernance,
  toWingsGroupLeadPublicConfig,
  validateWingsGroupLeadContract,
  validateWingsGroupContactDetails,
  validateWingsGroupRequiredFields,
  WINGSGROUP_SITE_CODE,
} from '@/lead-capture/wingsGroupV3'
import { getCurrentLocale, getCurrentSite } from '@/utilities/siteContext'
import { isCopyLocale } from '@/utilities/locales'
import { domainCandidates } from '@/utilities/siteDomains'
import { incrementMetric, logOperationalEvent } from '@/observability'
import {
  getRunOwnedPreviewLeadPath,
  hasExplicitWingsGroupLocalDraftPreviewSignal,
  isExplicitWingsGroupLocalDraftPreviewRequest,
} from '@/wingsgroup/localPreview'
import { DepartureSoldOutError, resolveDepartureLeadContext } from '@/lead-capture/departureLeadContext'
import { hasInvalidHoldFields, readHoldRequestStatus } from '@/lead-capture/holdRequestStatus'
import { getWingsGoHoldForm, isWingsGoContactConsent, resolveWingsGoContactForm } from '@/lead-capture/wingsGoContactForm'

const json = (body: Record<string, unknown>, status: number): Response =>
  Response.json(body, {
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json',
    },
    status,
  })

type PayloadClient = Awaited<ReturnType<typeof getPayload>>

const accepted = (extra: Record<string, unknown> = {}): Response =>
  json({ status: 'accepted', ...extra }, 202)
const relationID = (value: unknown): number | string | null => {
  if (typeof value === 'number' || typeof value === 'string') return value
  if (!value || typeof value !== 'object' || !('id' in value)) return null
  const id = (value as { id?: unknown }).id
  return typeof id === 'number' || typeof id === 'string' ? id : null
}

const persistenceErrorDetails = (error: unknown) => {
  const record = error && typeof error === 'object' ? (error as Record<string, unknown>) : null
  const data = Array.isArray(record?.data) ? record.data : []
  const dataRecord =
    record?.data && typeof record.data === 'object' && !Array.isArray(record.data)
      ? (record.data as Record<string, unknown>)
      : null
  const validationEntries = [
    ...data,
    ...(Array.isArray(dataRecord?.errors) ? dataRecord.errors : []),
  ]
  const validationPaths = validationEntries
    .flatMap((entry) => {
      if (!entry || typeof entry !== 'object') return []
      const path = (entry as Record<string, unknown>).path
      return typeof path === 'string' && /^[A-Za-z0-9_[\].-]{1,160}$/.test(path) ? [path] : []
    })
    .filter((path, index, paths) => paths.indexOf(path) === index)
    .sort()
    .slice(0, 12)

  return {
    error_data_keys: dataRecord
      ? Object.keys(dataRecord)
          .filter((key) => /^[A-Za-z0-9_-]{1,64}$/.test(key))
          .sort()
          .slice(0, 12)
      : [],
    error_keys: record
      ? Object.keys(record)
          .filter((key) => /^[A-Za-z0-9_-]{1,64}$/.test(key))
          .sort()
          .slice(0, 12)
      : [],
    error_name: error instanceof Error ? error.name : 'unknown',
    error_status: typeof record?.status === 'number' ? record.status : null,
    validation_paths: validationPaths,
  }
}

const getWingsGroupSettings = async (
  payload: PayloadClient,
  siteID: number | string,
): Promise<unknown | null> => {
  const settings = await payload.find({
    collection: 'site-settings',
    depth: 0,
    limit: 2,
    overrideAccess: true,
    pagination: false,
    where: { site: { equals: siteID } },
  })

  return settings.docs.length === 1 ? settings.docs[0] : null
}

const trustedContextHeadersPresent = (request: Request): boolean =>
  request.headers.get('x-site-context-source') === 'proxy' &&
  Boolean(request.headers.get('x-site-host')) &&
  Boolean(request.headers.get('x-client-ip'))

const writePreviewLead = async ({
  fields,
  formID,
  governance,
  path: previewPath,
  siteID,
}: {
  fields: Array<{ field: string; value: string }>
  formID: Form['id']
  governance: unknown
  path: string
  siteID: number | string
}) => {
  await mkdir(path.dirname(previewPath), { recursive: true })
  await appendFile(
    previewPath,
    `${JSON.stringify({
      fields,
      formID,
      governance,
      receivedAt: new Date().toISOString(),
      siteID,
    })}\n`,
    'utf8',
  )
}

export async function POST(request: Request): Promise<Response> {
  if (!trustedContextHeadersPresent(request)) {
    return json({ error: 'Invalid submission.' }, 400)
  }

  const contentType = request.headers.get('content-type') || ''
  if (!contentType.toLowerCase().startsWith('application/json')) {
    return json({ error: 'Invalid submission.' }, 415)
  }

  const declaredLength = Number(request.headers.get('content-length') || 0)
  if (Number.isFinite(declaredLength) && declaredLength > MAX_LEAD_BODY_BYTES) {
    return json({ error: 'Invalid submission.' }, 413)
  }

  let input
  try {
    input = parseLeadRequest(await request.text())
  } catch (error) {
    return json({ error: 'Invalid submission.' }, error instanceof LeadValidationError ? 400 : 500)
  }

  // The domain/proxy-derived resolver is authoritative. Public form data never
  // supplies a site identifier.
  const site = await getCurrentSite()
  const payload = await getPayload({ config: configPromise })
  const isWingsGroupV3 = site.code === WINGSGROUP_SITE_CODE
  const currentLocale = await getCurrentLocale()
  const requestedLocale = input.locale
  if (requestedLocale && !isCopyLocale(requestedLocale)) {
    return json({ error: 'Invalid submission.' }, 400)
  }
  const trustedLocale = request.headers.get('x-locale')
  const resolvedLocale = isCopyLocale(trustedLocale)
    ? trustedLocale
    : requestedLocale || (currentLocale === 'en' ? 'en' : 'vi')
  const previewSignal =
    isWingsGroupV3 &&
    (await hasExplicitWingsGroupLocalDraftPreviewSignal({
      headers: request.headers,
      locale: resolvedLocale,
      siteCode: site.code,
    }))
  const previewUser = previewSignal
    ? (
        await payload.auth({
          headers: request.headers,
          req: request as PayloadRequest,
        })
      ).user
    : null
  if (previewSignal && !previewUser) {
    return json({ error: 'Preview authentication is required.' }, 403)
  }
  const previewLeadPath =
    previewUser &&
    (await isExplicitWingsGroupLocalDraftPreviewRequest({
      headers: request.headers,
      locale: resolvedLocale,
      siteCode: site.code,
      user: previewUser,
    }))
      ? getRunOwnedPreviewLeadPath()
      : null

  // A release may intentionally defer email-provider configuration. The only
  // local exception is the authenticated, explicit preview sink above.
  const ip = getClientIP(request.headers)
  const isStatusLookup = new URL(request.url).searchParams.get('mode') === 'status'
  if (isStatusLookup && (site.code !== 'wings-go' || input.context?.intent !== 'hold-seat' || previewLeadPath)) {
    return json({ error: 'Not found.' }, 404)
  }
  let store: ReturnType<typeof createLeadRedisStore> | undefined
  let rate: { allowed: boolean; requiresChallenge: boolean } = {
    allowed: true,
    requiresChallenge: false,
  }
  if (!previewLeadPath) {
    try {
      store = createLeadRedisStore()
      rate = await store.checkIPRateLimit({ ip: isStatusLookup ? `hold-status:${ip}` : ip })
    } catch {
      if (isStatusLookup) return json({ status: 'unknown' }, 503)
      // Only a persisted match may proceed when Redis admission is unavailable.
      store = undefined
    }
    if (!rate.allowed) {
      return isStatusLookup
        ? json({ status: 'unknown' }, 429)
        : json({ error: 'Please try again later.' }, 429)
    }
  }
  const forms = await payload.find({
    collection: 'forms',
    depth: 0,
    limit: 1,
    overrideAccess: true,
    pagination: false,
    where: {
      and: [{ id: { equals: input.formId } }, { site: { equals: site.id } }],
    },
  })
  const form = forms.docs[0]
  if (!form || String(relationID(form.site)) !== String(site.id)) {
    return json({ error: 'Invalid submission.' }, 400)
  }

  if (isStatusLookup) {
    if (input.honeypot) return json({ status: 'unknown' }, 200)
    try {
      return await readHoldRequestStatus({ payload, input, siteID: site.id, formID: form.id, locale: resolvedLocale })
    } catch {
      return json({ status: 'unknown' }, 503)
    }
  }

  // A filled honeypot receives the same success response as a real lead so it
  // cannot be used to tune a bot. No submission or email is created.
  if (input.honeypot) return accepted()

  const scopedKey = getLeadIdempotencyKey(input, site.id, form.id)
  const idempotencyKey = createHash('sha256').update(scopedKey).digest('hex')
  const findSavedSubmission = async () => {
    // No request/transaction is reused, including after an uncertain create.
    const saved = await payload.find({
      collection: 'form-submissions',
      depth: 0,
      limit: 1,
      overrideAccess: true,
      pagination: false,
      select: { form: true },
      where: {
        and: [
          { idempotencyKey: { equals: idempotencyKey } },
          { site: { equals: site.id } },
          { form: { equals: form.id } },
        ],
      },
    })
    return saved.docs[0]
  }
  if (!previewLeadPath) {
    try {
      if (await findSavedSubmission()) return accepted()
      if (!store) return json({ error: 'Service temporarily unavailable.' }, 503)
      if (await store.preserveLegacyIdempotency(scopedKey, input.idempotencyKey)) {
        return json({ error: 'Submission requires reconciliation. Please contact WingsTravel.' }, 409)
      }
      if (process.env.LEAD_DELIVERY_REQUIRED === 'false') {
        return json({ error: 'Lead delivery is temporarily unavailable.' }, 503)
      }
    } catch {
      return json({ error: 'Service temporarily unavailable.' }, 503)
    }
  }
  if (rate.requiresChallenge) {
    if (!process.env.TURNSTILE_SECRET_KEY || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
      return json({ error: 'Service temporarily unavailable.' }, 503)
    }

    const verified = await verifyTurnstile({
      expectedHosts: [
        ...domainCandidates(site.primaryDomain),
        ...((site.additionalDomains || []) as Array<{ domain?: null | string }>).flatMap(
          ({ domain }) => domainCandidates(domain),
        ),
      ],
      ip,
      token: input.turnstileToken,
    }).catch(() => false)

    if (!verified) {
      return json(
        {
          challengeRequired: true,
          error: 'Additional verification is required.',
          siteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null,
        },
        403,
      )
    }
  }

  let normalizedFields
  try {
    const isWingsGoHold = site.code === 'wings-go' && input.context?.intent === 'hold-seat'
    let validationForm = form
    if (isWingsGoHold) {
      if (hasInvalidHoldFields(input)) {
        return json({ status: 'not_saved', code: 'invalid_hold_fields' }, 422)
      }
      const contactForm = await resolveWingsGoContactForm({ locale: resolvedLocale, payload, siteID: site.id })
      if (!contactForm || String(contactForm.id) !== String(form.id)) {
        return json({ error: 'Invalid submission.' }, 400)
      }
      validationForm = getWingsGoHoldForm(form, false)
    } else if (site.code === 'wings-go' && form.fields?.some(isWingsGoContactConsent)) {
      const contactForm = await resolveWingsGoContactForm({ locale: resolvedLocale, payload, siteID: site.id })
      if (contactForm && String(contactForm.id) === String(form.id)) {
        validationForm = {
          ...form,
          fields: form.fields.map((field) =>
            isWingsGoContactConsent(field) ? { ...field, required: false } : field,
          ),
        }
      }
    }
    normalizedFields = validateFieldsForForm(validationForm, input.submissionData, {
      phonePattern: site.code === 'wings-go' ? /^0\d{9}$/u : undefined,
    })
    if (isWingsGoHold) {
      const guests = Number(normalizedFields.find(({ field }) => field === 'guests')?.value)
      if (!Number.isInteger(guests) || guests < 1 || guests > 99) {
        return json({ error: 'Invalid submission.' }, 400)
      }
      input.context = { ...input.context, guests }
    }
  } catch {
    return json({ error: 'Invalid submission.' }, 400)
  }

  let wingsGroupContext:
    | {
        locale: 'en' | 'vi'
        consentVersion: string
        consentedAt: string
        preferredChannel?: 'callback' | 'messenger' | 'whatsapp' | 'zalo'
        retentionUntil: string
        sourcePath: string
      }
    | undefined

  if (isWingsGroupV3) {
    const [settings, locale] = await Promise.all([
      getWingsGroupSettings(payload, site.id),
      Promise.resolve(resolvedLocale),
    ])
    const sourcePath = resolveTrustedLeadSourcePath({ currentLocale: locale, request, site })
    const governance = resolveWingsGroupLeadGovernance(settings, locale, {
      allowPendingPrivacy: Boolean(previewLeadPath),
    })
    if (!governance) {
      logOperationalEvent('warn', 'lead_configuration_unavailable', {
        locale,
        request_id: request.headers.get('x-request-id'),
        site_code: site.code,
        status_code: 503,
      })
      return json({ error: 'Service temporarily unavailable.' }, 503)
    }

    try {
      validateWingsGroupRequiredFields(normalizedFields)
      const contract = validateWingsGroupLeadContract(input.leadContract, governance)
      validateWingsGroupContactDetails(normalizedFields, contract.preferredChannel)
      const consentedAt = new Date()
      wingsGroupContext = {
        consentVersion: contract.consentVersion,
        consentedAt: consentedAt.toISOString(),
        locale: locale === 'en' ? 'en' : 'vi',
        ...(contract.preferredChannel ? { preferredChannel: contract.preferredChannel } : {}),
        retentionUntil: getWingsGroupRetentionUntil(consentedAt),
        sourcePath: normalizeTrustedLeadSourcePath(sourcePath),
      }
    } catch {
      logOperationalEvent('warn', 'lead_validation_rejected', {
        locale,
        request_id: request.headers.get('x-request-id'),
        result: 'rejected',
        site_code: site.code,
        status_code: 400,
      })
      return json({ error: 'Invalid submission.' }, 400)
    }
  }

  if (previewLeadPath) {
    try {
      await writePreviewLead({
        fields: normalizedFields.map(({ field, value }) => ({ field, value })),
        formID: form.id,
        governance: wingsGroupContext,
        path: previewLeadPath,
        siteID: site.id,
      })
    } catch {
      return json({ error: 'Service temporarily unavailable.' }, 503)
    }

    logOperationalEvent('info', 'lead_submission_preview_accepted', {
      request_id: request.headers.get('x-request-id'),
      result: 'accepted',
      site_code: site.code,
      status_code: 202,
    })
    return accepted({ preview: true })
  }

  try {
    const siteFormRate = await store!.checkValidatedRateLimits({
      formId: form.id,
      siteCode: site.code,
    })
    if (!siteFormRate.allowed) return json({ error: 'Please try again later.' }, 429)
  } catch {
    return json({ error: 'Service temporarily unavailable.' }, 503)
  }

  let resolvedContext
  try {
    resolvedContext = isWingsGroupV3 ? input.context : await resolveDepartureLeadContext({
        context: input.context,
        payload,
        siteID: site.id,
        reportSoldOut: site.code === 'wings-go',
      })
  } catch (error) {
    if (error instanceof DepartureSoldOutError) {
      return json({ code: 'departure_sold_out', context: error.context }, 409)
    }
    return json({ error: 'Service temporarily unavailable.' }, 503)
  }
  if (resolvedContext === null) return json({ error: 'Invalid submission.' }, 400)

  let submission
  try {
    const enquiryContext = isWingsGroupV3
      ? input.context
        ? {
            discovery: input.context.discovery,
            tourId: input.context.tourId,
            tourSlug: input.context.tourSlug,
          }
        : undefined
      : resolvedContext
    submission = await payload.create({
      collection: 'form-submissions',
      data: {
        deliveryStatus: 'pending',
        deliveryUpdatedAt: new Date().toISOString(),
        enquiryContext,
        form: form.id,
        idempotencyKey,
        site: site.id,
        submissionData: normalizedFields.map(({ field, value }) => ({ field, value })),
        wingsGroupLead: wingsGroupContext,
      },
      overrideAccess: true,
    })
  } catch (error) {
    // Uniqueness races and a lost commit response both need durable evidence.
    if (await findSavedSubmission().catch(() => undefined)) return accepted()
    payload.logger.error({
      msg: 'Lead submission persistence failed.',
      siteCode: site.code,
      ...persistenceErrorDetails(error),
    })
    return json({ error: 'Service temporarily unavailable.' }, 503)
  }
  incrementMetric('wingstravel_lead_submissions_total', { site: site.code })

  try {
    // The task is persisted by Payload. Its configured exponential retries and
    // failed job state provide durable retry/dead-letter behavior.
    const queue = payload.jobs.queue as (args: {
      input: {
        fields: Array<{ label: string; value: string }>
        formTitle: string
        siteCode: string
        submissionId: string
      }
      overrideAccess: boolean
      queue: string
      task: string
    }) => Promise<unknown>
    const job = {
      input: {
        fields: normalizedFields.map(({ label, value }) => ({ label, value })),
        formTitle: form.title,
        siteCode: site.code,
        submissionId: String(submission.id),
      },
      overrideAccess: true,
      queue: 'lead-notifications',
      task: 'sendLeadNotification',
    }
    let queued = false
    let queueError: unknown
    for (let attempt = 0; attempt < 3 && !queued; attempt += 1) {
      try {
        await queue(job)
        queued = true
      } catch (error) {
        queueError = error
        if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 100 * 2 ** attempt))
      }
    }
    if (!queued) throw queueError || new Error('Lead notification queue failed.')
    await payload.update({
      collection: 'form-submissions',
      id: submission.id,
      data: {
        deliveryErrorCode: null,
        deliveryStatus: 'queued',
        deliveryUpdatedAt: new Date().toISOString(),
      },
      overrideAccess: true,
    })
  } catch (error) {
    // The record starts as pending, so even if this status update fails the
    // database-backed reconciler can still recover it. Redis is not used as a
    // delivery ledger.
    await payload
      .update({
        collection: 'form-submissions',
        id: submission.id,
        data: {
          deliveryErrorCode: 'queue_unavailable',
          deliveryStatus: 'queue_failed',
          deliveryUpdatedAt: new Date().toISOString(),
        },
        overrideAccess: true,
      })
      .catch(() => undefined)
    payload.logger.error({
      msg: 'Lead notification could not be queued.',
      siteCode: site.code,
      submissionId: submission.id,
      ...persistenceErrorDetails(error),
    })
    incrementMetric('wingstravel_lead_queue_failures_total', { site: site.code })
    logOperationalEvent('error', 'lead_queue_failed', {
      site_code: site.code,
      submission_id: submission.id,
    })
  }

  logOperationalEvent('info', 'lead_submission_accepted', {
    locale: wingsGroupContext?.locale,
    request_id: request.headers.get('x-request-id'),
    result: 'accepted',
    site_code: site.code,
    status_code: 202,
  })

  return accepted()
}

export async function GET(request: Request): Promise<Response> {
  if (!trustedContextHeadersPresent(request)) {
    return json({ error: 'Invalid request.' }, 400)
  }

  const site = await getCurrentSite()
  if (site.code !== WINGSGROUP_SITE_CODE) return json({ enabled: false }, 200)

  const payload = await getPayload({ config: configPromise })
  const locale = await getCurrentLocale()
  const requestedLocale = new URL(request.url).searchParams.get('locale')
  if (requestedLocale && !isCopyLocale(requestedLocale)) {
    return json({ error: 'Invalid request.' }, 400)
  }
  const trustedLocale = request.headers.get('x-locale')
  const resolvedLocale = isCopyLocale(trustedLocale)
    ? trustedLocale
    : requestedLocale || (locale === 'en' ? 'en' : 'vi')
  const previewSignal = await hasExplicitWingsGroupLocalDraftPreviewSignal({
    headers: request.headers,
    locale: resolvedLocale,
    siteCode: site.code,
  })
  const previewUser = previewSignal
    ? (
        await payload.auth({
          headers: request.headers,
          req: request as PayloadRequest,
        })
      ).user
    : null
  if (previewSignal && !previewUser) {
    return json({ error: 'Preview authentication is required.' }, 403)
  }
  const previewLeadPath =
    previewUser &&
    (await isExplicitWingsGroupLocalDraftPreviewRequest({
      headers: request.headers,
      locale: resolvedLocale,
      siteCode: site.code,
      user: previewUser,
    }))
      ? getRunOwnedPreviewLeadPath()
      : null

  if (process.env.LEAD_DELIVERY_REQUIRED === 'false' && !previewLeadPath) {
    return json({ available: false, enabled: true, reason: 'configuration-unavailable' }, 200)
  }

  const settings = await getWingsGroupSettings(payload, site.id).catch(() => null)

  return json(
    toWingsGroupLeadPublicConfig(settings, resolvedLocale, {
      allowPendingPrivacy: Boolean(previewLeadPath),
    }),
    200,
  )
}
