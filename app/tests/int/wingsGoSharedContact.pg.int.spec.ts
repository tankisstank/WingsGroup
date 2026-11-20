import configPromise from '@payload-config'
import { createLocalReq, getPayload, type Payload } from 'payload'
import { createHash, randomUUID } from 'node:crypto'
import { sql } from '@payloadcms/db-postgres'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

let activeSite: any
vi.mock('@/utilities/siteContext', () => ({
  getCurrentLocale: async () => 'vi',
  getCurrentSite: async () => activeSite,
}))

import { POST } from '@/app/(payload)/api/lead-submissions/route'
import { GET } from '@/app/(payload)/api/wingsgo-contact-form/route'
import { getSharedRedisClient } from '@/infrastructure/redis/client'
import { getLeadIdempotencyKey } from '@/lead-capture/redis'
import { parseLeadRequest } from '@/lead-capture/validation'

const enabled = process.env.US077_CONTACT_TEST === 'true'
const runContext = { disableRevalidate: true, seed: true }
const confirmationMessage = { root: {
  type: 'root', version: 1, direction: 'ltr' as const, format: '' as const, indent: 0,
  children: [{ type: 'paragraph', version: 1, children: [{ type: 'text', version: 1, text: 'QA request received', format: 0, detail: 0, mode: 'normal', style: '' }], direction: 'ltr', format: '', indent: 0 }],
} }
let payload: Payload
let form: any
let otherForm: any
let tour: any
let departures: any[]
let contactPage: any
let sequence = 1
const submissions: Array<{ id: number; messageID?: string; source: string }> = []
const ip = () => `198.18.${process.pid % 250}.${sequence++}`
const request = (body: Record<string, unknown>, clientIP = ip(), status = false) => new Request(`http://wingsgo.vn/api/lead-submissions${status ? '?mode=status' : ''}`, {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    'x-site-context-source': 'proxy',
    'x-site-host': 'wingsgo.vn',
    'x-client-ip': clientIP,
    referer: 'http://wingsgo.vn/tour/us077-seoul',
  },
  body: JSON.stringify(body),
})
const holdBody = (index = 0, overrides: Record<string, unknown> = {}) => ({
  formId: form.id,
  idempotencyKey: randomUUID(),
  context: {
    intent: 'hold-seat',
    tourId: String(tour.id),
    departureId: String(departures[index].id),
    departureDate: index === 0 ? '2027-05-20' : '2027-05-21',
    guests: 4,
    source: index === 0 ? 'tour-detail-departures' : 'schedule',
  },
  submissionData: [
    { field: 'full-name', value: 'US077 QA isolated' },
    { field: 'phone', value: '0903000222' },
    { field: 'guests', value: 4 },
  ],
  ...overrides,
})
const countLeads = async () => (await payload.count({ collection: 'form-submissions', overrideAccess: true })).totalDocs
const scopedKey = (body: Record<string, unknown>) => getLeadIdempotencyKey(parseLeadRequest(JSON.stringify(body)), activeSite.id, form.id)
const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const savedFor = async (body: Record<string, unknown>) => (await payload.find({
  collection: 'form-submissions', depth: 0, overrideAccess: true,
  where: { idempotencyKey: { equals: digest(scopedKey(body)) } },
})).docs

describe.skipIf(!enabled)('US-077 PostgreSQL + Redis + Mailpit contact request', () => {
  beforeAll(async () => {
    const database = new URL(process.env.DATABASE_URL || '')
    if (database.hostname !== '127.0.0.1' || database.pathname !== '/us077_contact') {
      throw new Error('Requires the run-owned local us077_contact PostgreSQL database.')
    }
    for (const variable of ['REDIS_URL', 'US077_MAILPIT_URL']) {
      if (new URL(process.env[variable] || '').hostname !== '127.0.0.1') throw new Error(`Unsafe ${variable}`)
    }
    if (process.env.SMTP_HOST !== '127.0.0.1' || process.env.LEAD_NOTIFICATION_TO !== 'us077-qa@example.invalid') {
      throw new Error('SMTP must target the local Mailpit sink and QA inbox only.')
    }
    payload = await getPayload({ config: configPromise })
    const user = await payload.create({ collection: 'users', data: {
      name: 'US077 isolated QA', email: `us077-${randomUUID()}@example.invalid`, password: randomUUID(), role: 'super-admin',
    } })
    const fixtureRequest = await createLocalReq({ user }, payload)
    activeSite = (await payload.find({ collection: 'sites', where: { code: { equals: 'wings-go' } } })).docs[0] || await payload.create({ collection: 'sites', context: runContext, data: {
      code: 'wings-go', name: 'WingsGo QA', isActive: true, primaryDomain: 'wingsgo.vn',
      defaultLocale: 'vi', supportedLocales: ['vi', 'en'],
    } })
    const otherSite = (await payload.find({ collection: 'sites', where: { code: { equals: 'wings-group' } } })).docs[0] || await payload.create({ collection: 'sites', context: runContext, data: {
      code: 'wings-group', name: 'WingsGroup QA', isActive: true, primaryDomain: 'wingsgroup.vn',
      defaultLocale: 'vi', supportedLocales: ['vi', 'en'],
    } })
    form = await payload.create({ collection: 'forms', context: runContext, data: {
      site: activeSite.id, title: 'US077 contact CMS', confirmationType: 'message', confirmationMessage,
      fields: [
        { blockType: 'text', name: 'full-name', label: 'Họ và tên', required: true },
        { blockType: 'text', name: 'phone', label: 'Số điện thoại', required: true },
        { blockType: 'email', name: 'email', label: 'Email', required: false },
        { blockType: 'number', name: 'guests', label: 'Số khách', required: true },
        { blockType: 'textarea', name: 'message', label: 'Lời nhắn', required: false },
        { blockType: 'checkbox', name: 'consent', label: 'Đồng ý cho WingsGo liên hệ', required: true },
      ],
    } })
    otherForm = await payload.create({ collection: 'forms', context: runContext, data: {
      site: otherSite.id, title: 'Other tenant form', fields: [], confirmationType: 'message', confirmationMessage,
    } })
    const existingContact = (await payload.find({ collection: 'pages', depth: 0, where: {
      and: [{ site: { equals: activeSite.id } }, { pathname: { equals: '/lien-he' } }],
    } })).docs[0]
    const contactData = {
      site: activeSite.id, title: 'Liên hệ WingsGo', slug: 'lien-he', pathname: '/lien-he', _status: 'published',
      hero: { type: 'none' }, layout: [{ blockType: 'formBlock', form: form.id, enableIntro: false }],
    }
    contactPage = existingContact
      ? await payload.update({ collection: 'pages', id: existingContact.id, req: fixtureRequest, context: runContext, locale: 'vi', data: contactData as any })
      : await payload.create({ collection: 'pages', req: fixtureRequest, context: runContext, locale: 'vi', draft: false, data: contactData as any })
    await payload.update({ collection: 'pages', req: fixtureRequest, id: contactPage.id, context: runContext, locale: 'en', data: {
      title: 'Contact WingsGo', layout: [{ blockType: 'formBlock', form: form.id, enableIntro: false }],
    } })
    tour = (await payload.find({ collection: 'tour-products', where: {
      and: [{ site: { equals: activeSite.id } }, { slug: { equals: 'us077-seoul' } }],
    } })).docs[0] || await payload.create({ collection: 'tour-products', req: fixtureRequest, context: runContext, locale: 'vi', draft: false, data: {
      site: activeSite.id, title: 'US077 Seoul QA', slug: 'us077-seoul', market: 'korea',
      summary: 'Synthetic QA tour, not for sale', durationDays: 2, durationNights: 1,
      itineraryDays: [{ dayNumber: 1, title: 'Seoul', summary: 'Synthetic itinerary' }], _status: 'published',
    } as any })
    tour = await payload.update({ collection: 'tour-products', req: fixtureRequest, id: tour.id, context: runContext, locale: 'vi', data: {
      title: 'US077 Seoul QA', summary: 'Synthetic QA tour, not for sale',
      primaryCTA: { mode: 'hold-seat', label: 'Giữ chỗ ngay' },
      sectionVisibility: Array.from(new Set([...(tour.sectionVisibility || []), 'sticky-cta'])),
      itineraryDays: [{ ...tour.itineraryDays?.[0], dayNumber: 1, title: 'Seoul', summary: 'Synthetic itinerary' }],
    } })
    await payload.update({ collection: 'tour-products', req: fixtureRequest, id: tour.id, context: runContext, locale: 'en', data: {
      title: 'US077 Seoul QA EN', summary: 'Synthetic QA tour',
      itineraryDays: tour.itineraryDays.map((day: any) => ({ ...day, title: 'Seoul', summary: 'Synthetic itinerary' })),
    } })
    departures = []
    for (const date of ['2027-05-19T17:00:00Z', '2027-05-20T17:00:00Z']) {
      const existing = (await payload.find({ collection: 'tour-departures', depth: 0, where: {
        and: [{ site: { equals: activeSite.id } }, { tourProduct: { equals: tour.id } }, { departureDate: { equals: date } }],
      } })).docs[0]
      departures.push(existing || await payload.create({ collection: 'tour-departures', context: runContext, data: {
        site: activeSite.id, tourProduct: tour.id, departureDate: date, _status: 'published',
        availabilityStatus: 'open', priceFrom: 12000000, currency: 'VND', airline: 'QA Airline',
        verifiedAt: new Date(Date.now() - 60_000).toISOString(),
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      } }))
    }
    const createPage = async (pathname: string, title: string, layout: unknown[]) => {
      const existing = (await payload.find({ collection: 'pages', depth: 0, where: {
        and: [{ site: { equals: activeSite.id } }, { pathname: { equals: pathname } }],
      } })).docs[0]
      return existing || payload.create({ collection: 'pages', req: fixtureRequest, context: runContext, locale: 'vi', draft: false, data: {
        site: activeSite.id, title, slug: pathname.split('/').filter(Boolean).at(-1) || 'home', pathname,
        hero: { type: 'none' }, layout, _status: 'published',
      } as any })
    }
    const links = [{ link: { type: 'custom', appearance: 'default', label: 'Gửi yêu cầu QA', url: '/lien-he' } }]
    const content = [{ blockType: 'cta', links }]
    const wrapper = await createPage('/tour/us077-seoul', 'US077 Seoul QA', content)
    await payload.update({ collection: 'tour-products', id: tour.id, req: fixtureRequest, context: runContext, locale: 'vi', data: { wrapperPage: wrapper.id } })
    await createPage('/tour', 'US077 catalog QA', content)
    await createPage('/lich-khoi-hanh', 'US077 schedule QA', content)
    await createPage('/us077-landing', 'US077 landing QA', content)
    if (process.env.US077_EVIDENCE_DIR) {
      await writeFile(path.join(process.env.US077_EVIDENCE_DIR, 'fixture.json'), JSON.stringify({
        siteID: activeSite.id, formID: form.id, tourID: tour.id, departures: departures.map((entry) => entry.id),
      }, null, 2))
    }
  }, 120_000)

  afterAll(async () => {
    if (enabled) {
      const client = getSharedRedisClient()
      if (client.status === 'ready') await client.quit()
      else client.disconnect()
      await payload?.destroy()
    }
  })

  it('loads the same contact CMS form, resolves the Vietnam day, omits private delivery settings and scopes the site', async () => {
    const response = await GET(new Request(`http://wingsgo.vn/api/wingsgo-contact-form?intent=hold-seat&tourId=${tour.id}&departureId=${departures[0].id}&source=homepage-departures&locale=en`))
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.form.id).toBe(form.id)
    expect(body.form).not.toHaveProperty('emails')
    expect(body.context).toMatchObject({ departureDate: '2027-05-20', source: 'homepage-departures', tourTitle: 'US077 Seoul QA EN' })
    expect(body.form.fields.map((field: any) => field.name)).toEqual(['full-name', 'phone', 'guests'])
    const ownSite = activeSite
    activeSite = { ...activeSite, code: 'wings-group' }
    expect((await GET(new Request('http://wingsgroup.vn/api/wingsgo-contact-form'))).status).toBe(404)
    activeSite = ownSite
  })

  it('stores both selected departures with correct site/tour/Vietnam date/source/guests; duplicate retry creates once', async () => {
    for (let index = 0; index < 2; index += 1) {
      const body = holdBody(index)
      const before = await countLeads()
      expect((await POST(request(body))).status).toBe(202)
      expect((await POST(request(body))).status).toBe(202)
      expect(await countLeads()).toBe(before + 1)
      const lead = (await payload.find({ collection: 'form-submissions', depth: 0, sort: '-id', limit: 1, overrideAccess: true })).docs[0]
      expect(lead.site).toBe(activeSite.id)
      expect(lead.enquiryContext).toMatchObject({
        departureId: String(departures[index].id), departureDate: index ? '2027-05-21' : '2027-05-20',
        tourId: String(tour.id), source: index ? 'schedule' : 'tour-detail-departures',
      })
      expect(lead.submissionData).toContainEqual(expect.objectContaining({ field: 'guests', value: '4' }))
      expect(lead.deliveryStatus).toBe('queued')
      submissions.push({ id: lead.id, source: String(lead.enquiryContext?.source) })
    }
  })

  it('stores contact without consent and accepts an old form submission with the checkbox', async () => {
    const current = holdBody(0, { context: { intent: 'contact' } })
    expect((await POST(request(current))).status).toBe(202)
    expect((await savedFor(current))[0]?.submissionData?.map(({ field }) => field)).not.toContain('consent')
    const base = holdBody()
    const legacy = {
      ...base,
      submissionData: [...base.submissionData, { field: 'consent', value: true }],
    }
    expect((await POST(request(legacy))).status).toBe(202)
    expect(await savedFor(legacy)).toHaveLength(1)
  })

  it('rejects invalid phone/guests/email, wrong tenant and forged dates without persistence', async () => {
    const before = await countLeads()
    const base = holdBody()
    const cases = [
      { submissionData: base.submissionData.map((field) => field.field === 'phone' ? { ...field, value: 'invalid' } : field) },
      { submissionData: base.submissionData.map((field) => field.field === 'guests' ? { ...field, value: 100 } : field) },
      { formId: otherForm.id },
      { context: { ...base.context, departureDate: '2027-06-15' } },
      { context: { ...base.context, tourId: '999999' } },
      { context: { intent: 'contact' }, submissionData: [...base.submissionData, { field: 'email', value: 'bad@email' }] },
    ]
    for (const [index, invalid] of cases.entries()) {
      const response = await POST(request({ ...base, ...invalid, idempotencyKey: randomUUID() }))
      expect(response.status).toBe(index < 2 ? 422 : 400)
      if (index < 2) expect(await response.json()).toEqual({ status: 'not_saved', code: 'invalid_hold_fields' })
    }
    expect(await countLeads()).toBe(before)
  })

  it('reads a stored receipt without creating or notifying, retains the original hash snapshot and scopes lookup', async () => {
    const body = holdBody()
    body.submissionData = body.submissionData.map((field) => field.field === 'guests' ? { ...field, value: 5 } : field)
    expect((await POST(request(body))).status).toBe(202)
    const before = await countLeads()
    const jobsBefore = (await payload.count({ collection: 'payload-jobs' })).totalDocs
    const result = await POST(request({ ...body, formId: `0${body.formId}`, turnstileToken: 'refreshed' }, undefined, true))
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual({ status: 'saved', receipt: {
      tourId: String(tour.id), departureId: String(departures[0].id), departureDate: '2027-05-20',
      guests: 5, phoneMasked: '090 ••• 222', tourTitle: 'US077 Seoul QA',
    } })
    expect((await (await POST(request({ ...body, idempotencyKey: randomUUID() }, undefined, true))).json()).status).toBe('unknown')
    const invalid = holdBody()
    invalid.submissionData = invalid.submissionData.map((field) => field.field === 'phone' ? { ...field, value: 'invalid' } : field)
    expect(await (await POST(request(invalid, undefined, true))).json()).toEqual({ status: 'not_saved', code: 'invalid_hold_fields' })
    const own = activeSite
    activeSite = { ...activeSite, id: typeof otherForm.site === 'object' ? otherForm.site.id : otherForm.site }
    try { expect((await POST(request(body, undefined, true))).status).toBe(400) } finally { activeSite = own }
    expect(await countLeads()).toBe(before)
    expect((await payload.count({ collection: 'payload-jobs' })).totalDocs).toBe(jobsBefore)
  })

  it('reports only a validated sold-out row; prior saved evidence still wins after sell-out', async () => {
    const body = holdBody()
    expect((await POST(request(body))).status).toBe(202)
    await payload.update({ collection: 'tour-departures', id: departures[0].id, context: runContext, data: { availabilityStatus: 'sold-out' } })
    try {
      const response = await POST(request(holdBody()))
      expect(response.status).toBe(409)
      expect((await response.json()).code).toBe('departure_sold_out')
      const config = await GET(new Request(`http://wingsgo.vn/api/wingsgo-contact-form?intent=hold-seat&tourId=${tour.id}&departureId=${departures[0].id}`))
      expect(config.status).toBe(409)
      expect((await config.json()).context).toMatchObject({ departureId: String(departures[0].id), departureDate: '2027-05-20' })
      expect((await POST(request(body))).status).toBe(202)
      expect((await (await POST(request(body, undefined, true))).json()).status).toBe('saved')
      const forged = await POST(request({ ...holdBody(), context: { ...body.context, tourId: '999999' } }))
      expect(forged.status).toBe(400)
    } finally {
      await payload.update({ collection: 'tour-departures', id: departures[0].id, context: runContext, data: { availabilityStatus: 'open' } })
    }
  })

  it('blocks and persists uncertain legacy pending/accepted keys, including old unscoped UUID keys', async () => {
    const redis = getSharedRedisClient()
    const before = await countLeads()
    for (const [value, unscoped] of [['pending', false], ['accepted:999999', false], ['pending', true]] as const) {
      const body = holdBody()
      const key = `wingstravel:${process.env.REDIS_KEY_PREFIX}:lead:idempotency:${digest(unscoped ? body.idempotencyKey : scopedKey(body))}`
      await redis.set(key, value, 'EX', 60)
      expect((await POST(request(body))).status).toBe(409)
      expect(await redis.ttl(key)).toBe(-1)
      expect((await POST(request(body))).status).toBe(409)
    }
    expect(await countLeads()).toBe(before)
  })

  it('forces both POST lookups to miss, then DB uniqueness allows one lead and only one immediate job', async () => {
    const body = holdBody()
    const before = await countLeads()
    const originalFind = payload.find.bind(payload)
    let arrivals = 0
    let release!: () => void
    const barrier = new Promise<void>((resolve) => { release = resolve })
    const find = vi.spyOn(payload, 'find').mockImplementation(async (args: any) => {
      const result = await originalFind(args)
      if (args.collection === 'form-submissions' && args.select?.form && arrivals < 2) {
        arrivals += 1
        if (arrivals === 2) release()
        await barrier
      }
      return result
    })
    const queue = vi.spyOn(payload.jobs, 'queue')
    try {
      const responses = await Promise.all([POST(request(body)), POST(request(body))])
      expect(arrivals).toBe(2)
      expect(responses.map(({ status }) => status)).toEqual([202, 202])
      expect(await countLeads()).toBe(before + 1)
      expect(queue).toHaveBeenCalledTimes(1)
    } finally {
      find.mockRestore()
      queue.mockRestore()
    }
    expect(await savedFor(body)).toHaveLength(1)
  })

  it('retries a pre-commit failure with the same key without leaving a Redis reservation', async () => {
    const body = holdBody()
    const originalCreate = payload.create.bind(payload)
    const create = vi.spyOn(payload, 'create').mockImplementationOnce(async (args: any) => {
      if (args.collection === 'form-submissions') throw new Error('US077 injected pre-commit failure')
      return originalCreate(args)
    })
    try { expect((await POST(request(body))).status).toBe(503) } finally { create.mockRestore() }
    expect(await savedFor(body)).toHaveLength(0)
    expect((await POST(request(body))).status).toBe(202)
    expect(await savedFor(body)).toHaveLength(1)
  })

  it('recovers a committed lead with no job after response loss, replays without Redis, and reconciles delivery', async () => {
    const body = holdBody()
    const originalCreate = payload.create.bind(payload)
    const create = vi.spyOn(payload, 'create').mockImplementationOnce(async (args: any) => {
      await originalCreate(args)
      throw new Error('US077 injected process boundary after commit before enqueue')
    })
    const queue = vi.spyOn(payload.jobs, 'queue')
    try {
      expect((await POST(request(body))).status).toBe(202)
      expect(queue).not.toHaveBeenCalled()
    } finally {
      create.mockRestore()
      queue.mockRestore()
    }
    const [lead] = await savedFor(body)
    expect(lead.deliveryStatus).toBe('pending')
    const redisURL = process.env.REDIS_URL
    delete process.env.REDIS_URL
    try {
      // A fresh request would503, but this committed replay needs no Redis.
      expect((await POST(request({ ...body, turnstileToken: 'refreshed-token' }))).status).toBe(202)
      expect((await POST(request(holdBody()))).status).toBe(503)
    } finally { process.env.REDIS_URL = redisURL }
    const db = (payload.db as any).drizzle
    await db.execute(sql`UPDATE "form_submissions" SET "created_at" = NOW() - INTERVAL '3 minutes' WHERE "id" = ${lead.id}`)
    await payload.jobs.queue({ task: 'reconcileLeadNotificationQueueFailures', queue: 'lead-reconciliation', input: {} })
    await payload.jobs.run({ queue: 'lead-reconciliation', limit: 10 })
    expect((await payload.findByID({ collection: 'form-submissions', id: lead.id })).deliveryStatus).toBe('queued')
    expect(await savedFor(body)).toHaveLength(1)
    submissions.push({ id: lead.id, source: 'commit-response-loss-reconciled' })
  })

  it('keeps DB replay valid after unrelated legacy cache expiry without new Redis idempotency keys', async () => {
    const body = holdBody()
    expect((await POST(request(body))).status).toBe(202)
    const key = `wingstravel:${process.env.REDIS_KEY_PREFIX}:lead:idempotency:${digest(scopedKey(body))}`
    const redis = getSharedRedisClient()
    expect(await redis.exists(key)).toBe(0)
    await redis.set(key, 'accepted:999999', 'PX', 10)
    await new Promise((resolve) => setTimeout(resolve, 30))
    expect(await redis.exists(key)).toBe(0)
    expect((await POST(request(body))).status).toBe(202)
    expect(await savedFor(body)).toHaveLength(1)
  })

  it('delivers queued leads to Mailpit and correlates saved lead, job status, Message-ID and received mail', async () => {
    await payload.jobs.run({ queue: 'lead-notifications', limit: 20 })
    const response = await fetch(`${process.env.US077_MAILPIT_URL}/api/v1/messages`)
    expect(response.ok).toBe(true)
    const inbox = await response.json() as { messages: Array<{ ID: string; MessageID: string; To: Array<{ Address: string }> }> }
    for (const submission of submissions) {
      const lead = await payload.findByID({ collection: 'form-submissions', id: submission.id, overrideAccess: true })
      expect(lead.deliveryStatus).toBe('delivered')
      const messageID = `wingstravel-lead-${submission.id}@127.0.0.1`
      const message = inbox.messages.find((entry) => entry.MessageID === messageID)
      expect(message, `Message-ID ${messageID}`).toBeDefined()
      expect(message?.To.map((entry) => entry.Address)).toContain('us077-qa@example.invalid')
      submission.messageID = messageID
    }
    if (process.env.US077_EVIDENCE_DIR) {
      await writeFile(path.join(process.env.US077_EVIDENCE_DIR, 'lead-mail-correlation.json'), JSON.stringify({
        checkedAt: new Date().toISOString(), submissions,
      }, null, 2))
    }
  })
})
