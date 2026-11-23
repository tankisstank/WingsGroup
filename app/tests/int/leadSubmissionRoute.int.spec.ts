import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { loadMultisiteAuditInventory } from '../helpers/multisiteAuditInventory'

const mocks = vi.hoisted(() => ({
  checkIPRateLimit: vi.fn(),
  checkValidatedRateLimits: vi.fn(),
  preserveLegacyIdempotency: vi.fn(),
  findSaved: vi.fn(),
  create: vi.fn(),
  find: vi.fn(),
  findByID: vi.fn(),
  getCurrentLocale: vi.fn(),
  getCurrentPublicPathname: vi.fn(),
  getCurrentSite: vi.fn(),
  getPayload: vi.fn(),
  jobsQueue: vi.fn(),
  update: vi.fn(),
  verifyTurnstile: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: mocks.getPayload }))
vi.mock('@/utilities/siteContext', () => ({
  getCurrentLocale: mocks.getCurrentLocale,
  getCurrentPublicPathname: mocks.getCurrentPublicPathname,
  getCurrentSite: mocks.getCurrentSite,
}))
vi.mock('@/lead-capture/turnstile', () => ({ verifyTurnstile: mocks.verifyTurnstile }))
vi.mock('@/lead-capture/redis', () => ({
  getLeadIdempotencyKey: (input: unknown, siteID: number, formID: number) => `${siteID}:${formID}:${createHash('sha256').update(JSON.stringify(input)).digest('hex')}`,
  createLeadRedisStore: () => ({
    checkIPRateLimit: mocks.checkIPRateLimit,
    checkValidatedRateLimits: mocks.checkValidatedRateLimits,
    preserveLegacyIdempotency: mocks.preserveLegacyIdempotency,
  }),
  getClientIP: () => '198.51.100.10',
}))

import { GET, POST } from '@/app/(payload)/api/lead-submissions/route'

const find = (args: { collection: string }) => args.collection === 'form-submissions'
  ? mocks.findSaved(args)
  : mocks.find(args)

const inventory = loadMultisiteAuditInventory()
const sitesWithForms = inventory.sites.filter((site) => site.formRouteSample)

const request = ({
  bodyOverrides = {},
  host = 'www.wingsgo.vn',
  referer = `https://${host}/lien-he`,
  mode,
}: {
  bodyOverrides?: Record<string, unknown>
  host?: string
  referer?: null | string
  mode?: string
} = {}) =>
  new Request(`https://${host}/api/lead-submissions${mode ? `?mode=${mode}` : ''}`, {
    body: JSON.stringify({
      formId: 7,
      idempotencyKey: '4cb68f3f-6dc9-4b3f-918b-74153f271abc',
      submissionData: [{ field: 'name', value: 'Alice' }],
      ...bodyOverrides,
    }),
    headers: new Headers({
      ...(referer ? { referer } : {}),
      'content-type': 'application/json',
      'x-site-context-source': 'proxy',
      'x-client-ip': '198.51.100.10',
      'x-site-host': host,
    }),
    method: 'POST',
  })

const configureWingsGroupContactTest = ({
  includeLegacyConsentField = false,
}: {
  includeLegacyConsentField?: boolean
} = {}) => {
  mocks.getCurrentSite.mockResolvedValue({
    code: 'wings-group',
    id: 9,
    primaryDomain: 'wingsgroup.vn',
  })
  mocks.getCurrentLocale.mockResolvedValue('vi')
  mocks.find.mockImplementation(async ({ collection }: { collection: string }) =>
    collection === 'site-settings'
      ? {
          docs: [
            {
              site: 9,
              wingsGroupV3: {
                consultationChannels: [{ key: 'zalo', state: 'unconfigured' }],
                enabled: true,
                privacy: {
                  approvalReference: 'privacy-approval-2026-08-14',
                  approvalState: 'approved',
                  consentEvidenceReference: 'consent-evidence-2026-08-14',
                  consentRequired: true,
                  consentVersion: 'wingsgroup-contact-v1',
                  dataSubjectContact: 'info@doicanhviet.com',
                  dataSubjectRightsEvidence: 'rights-evidence-2026-08-14',
                  dataSubjectRightsStatement: 'Legal-owner supplied rights statement.',
                  interBranchTransferAllowed: true,
                  policyRouteEn: '/en/chinh-sach-bao-mat',
                  policyRouteVi: '/chinh-sach-bao-mat',
                  policyVersion: 'wingsgroup-privacy-v1',
                  retentionMonths: 24,
                },
              },
            },
          ],
        }
      : {
          docs: [
            {
              fields: [
                { blockType: 'text', label: 'Full name', name: 'full-name', required: true },
                { blockType: 'email', label: 'Email', name: 'email', required: false },
                { blockType: 'text', label: 'Phone', name: 'phone', required: false },
                { blockType: 'textarea', label: 'Need', name: 'brief', required: true },
                ...(includeLegacyConsentField
                  ? [{ blockType: 'checkbox', label: 'Consent', name: 'consent', required: true }]
                  : []),
              ],
              id: 7,
              site: 9,
              title: 'WingsGroup Contact',
            },
          ],
        },
  )
}

describe('lead submission endpoint integration', () => {
  beforeEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
    mocks.getCurrentSite.mockResolvedValue({ code: 'wingsgo', id: 1, primaryDomain: 'wingsgo.vn' })
    mocks.getCurrentLocale.mockResolvedValue('vi')
    mocks.getCurrentPublicPathname.mockResolvedValue('/lien-he')
    mocks.getPayload.mockResolvedValue({
      create: mocks.create,
      find,
      findByID: mocks.findByID,
      jobs: { queue: mocks.jobsQueue },
      logger: { error: vi.fn() },
      update: mocks.update,
    })
    mocks.checkIPRateLimit.mockResolvedValue({
      allowed: true,
      ipCount: 1,
      requiresChallenge: false,
    })
    mocks.checkValidatedRateLimits.mockResolvedValue({ allowed: true, formCount: 1, ipCount: 1 })
    mocks.find.mockResolvedValue({
      docs: [
        {
          fields: [{ blockType: 'text', label: 'Name', name: 'name', required: true }],
          id: 7,
          site: 1,
          title: 'Contact',
        },
      ],
    })
    mocks.findSaved.mockReset().mockResolvedValue({ docs: [] })
    mocks.preserveLegacyIdempotency.mockReset().mockResolvedValue(false)
    mocks.update.mockResolvedValue({ id: 99 })
    mocks.create.mockResolvedValue({ id: 99 })
    mocks.jobsQueue.mockResolvedValue({ id: 100 })
    mocks.findByID.mockResolvedValue({ id: 42, title: 'QA tour', site: 1, _status: 'published' })
  })

  it('checks saved hold status with a masked receipt and no creation/delivery or submission quota', async () => {
    mocks.getCurrentSite.mockResolvedValue({ code: 'wings-go', id: 1 })
    mocks.findSaved.mockResolvedValue({ docs: [{
      id: 99, enquiryContext: { intent: 'hold-seat', tourId: '42', departureId: '10', departureDate: '2027-05-21' },
      submissionData: [{ field: 'phone', value: '0903000222' }, { field: 'guests', value: '4' }],
    }] })
    const result = await POST(request({ mode: 'status', bodyOverrides: { context: { intent: 'hold-seat', tourId: '42', departureId: '10' }, submissionData: [
      { field: 'name', value: 'Alice' }, { field: 'phone', value: '0903000222' }, { field: 'guests', value: 4 },
    ] } }))
    expect(result.status).toBe(200)
    expect(result.headers.get('cache-control')).toBe('no-store')
    const body = await result.json()
    expect(body).toEqual({ status: 'saved', receipt: {
      tourId: '42', tourTitle: 'QA tour', departureId: '10', departureDate: '2027-05-21', guests: 4, phoneMasked: '090 ••• 222',
    } })
    expect(JSON.stringify(body)).not.toContain('0903000222')
    expect(mocks.checkIPRateLimit).toHaveBeenCalledWith({ ip: 'hold-status:198.51.100.10' })
    expect(mocks.checkValidatedRateLimits).not.toHaveBeenCalled()
    expect(mocks.create).not.toHaveBeenCalled()
    expect(mocks.jobsQueue).not.toHaveBeenCalled()
  })

  it.each(['missing', 'failed', 'limited'])('keeps lookup %s unknown and never falls through to create', async (mode) => {
    mocks.getCurrentSite.mockResolvedValue({ code: 'wings-go', id: 1 })
    if (mode === 'failed') mocks.findSaved.mockRejectedValueOnce(new Error('DB unavailable'))
    if (mode === 'limited') mocks.checkIPRateLimit.mockResolvedValue({ allowed: false })
    const result = await POST(request({ mode: 'status', bodyOverrides: { context: { intent: 'hold-seat', tourId: '42', departureId: '10' }, submissionData: [
      { field: 'name', value: 'Alice' }, { field: 'phone', value: '0903000222' }, { field: 'guests', value: 4 },
    ] } }))
    expect((await result.json()).status).toBe('unknown')
    if (mode === 'limited') expect(mocks.findSaved).not.toHaveBeenCalled()
    expect(mocks.create).not.toHaveBeenCalled()
    expect(mocks.jobsQueue).not.toHaveBeenCalled()
    expect(mocks.preserveLegacyIdempotency).not.toHaveBeenCalled()
  })

  it('rejects non-WingsGo status lookup and other intents', async () => {
    expect((await POST(request({ mode: 'status' }))).status).toBe(404)
    mocks.getCurrentSite.mockResolvedValue({ code: 'wings-go', id: 1 })
    expect((await POST(request({ mode: 'status', bodyOverrides: { context: { intent: 'contact' } } }))).status).toBe(404)
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it('accepts an email-only WingsGroup lead and persists the trusted contract', async () => {
    configureWingsGroupContactTest()

    const response = await POST(
      request({
        bodyOverrides: {
          leadContract: {
            consent: true,
            consentVersion: 'wingsgroup-contact-v1',
          },
          submissionData: [
            { field: 'full-name', value: 'Alice' },
            { field: 'email', value: 'alice@example.com' },
            { field: 'brief', value: 'Consultation request' },
          ],
        },
        host: 'wingsgroup.vn',
      }),
    )

    expect(response.status).toBe(202)
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          site: 9,
          wingsGroupLead: expect.objectContaining({ sourcePath: '/lien-he' }),
        }),
      }),
    )
  })

  it('accepts callback intake with a valid phone and persists callback without a URL', async () => {
    configureWingsGroupContactTest()

    const response = await POST(
      request({
        bodyOverrides: {
          leadContract: {
            consent: true,
            consentVersion: 'wingsgroup-contact-v1',
            preferredChannel: 'callback',
          },
          submissionData: [
            { field: 'full-name', value: 'Alice' },
            { field: 'phone', value: '+84 912 345 678' },
            { field: 'brief', value: 'Please call me back' },
          ],
        },
        host: 'wingsgroup.vn',
      }),
    )

    expect(response.status).toBe(202)
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          wingsGroupLead: expect.objectContaining({
            preferredChannel: 'callback',
            sourcePath: '/lien-he',
          }),
        }),
      }),
    )
    const body = await GET(request({ host: 'wingsgroup.vn' })).then((result) => result.json())
    expect(body.channels).toContainEqual({
      key: 'callback',
      label: 'Chuyên viên gọi lại',
      state: 'pending-update',
    })
    expect(body.channels.find(({ key }: { key: string }) => key === 'callback')).not.toHaveProperty(
      'href',
    )
  })

  it('rejects WingsGroup leads without valid contact details or callback phone', async () => {
    configureWingsGroupContactTest()

    const noContact = await POST(
      request({
        bodyOverrides: {
          leadContract: { consent: true, consentVersion: 'wingsgroup-contact-v1' },
          submissionData: [
            { field: 'full-name', value: 'Alice' },
            { field: 'brief', value: 'Consultation request' },
          ],
        },
        host: 'wingsgroup.vn',
      }),
    )
    expect(noContact.status).toBe(400)

    const callbackWithoutPhone = await POST(
      request({
        bodyOverrides: {
          leadContract: {
            consent: true,
            consentVersion: 'wingsgroup-contact-v1',
            preferredChannel: 'callback',
          },
          submissionData: [
            { field: 'full-name', value: 'Alice' },
            { field: 'email', value: 'alice@example.com' },
            { field: 'brief', value: 'Please call me back' },
          ],
        },
        host: 'wingsgroup.vn',
      }),
    )
    expect(callbackWithoutPhone.status).toBe(400)
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it('rejects requests that did not pass through trusted context middleware', async () => {
    const untrusted = new Request('https://www.wingsgo.vn/api/lead-submissions', {
      body: JSON.stringify({
        formId: 7,
        idempotencyKey: '4cb68f3f-6dc9-4b3f-918b-74153f271abc',
        submissionData: [{ field: 'name', value: 'Alice' }],
      }),
      headers: {
        'content-type': 'application/json',
        cookie: '__prerender_bypass=browser-forged',
        'x-real-ip': '198.51.100.98',
        'x-site-code': 'wings-group',
        'x-site-context-source': 'proxy',
        'x-site-host': '127.0.0.1',
      },
      method: 'POST',
    })

    const response = await POST(untrusted)

    expect(response.status).toBe(400)
    expect(mocks.getPayload).not.toHaveBeenCalled()
  })

  it('rejects a rate-limited write before the durable lookup', async () => {
    mocks.checkIPRateLimit.mockResolvedValue({ allowed: false })
    const response = await POST(request())
    expect(response.status).toBe(429)
    expect(mocks.findSaved).not.toHaveBeenCalled()
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it('fails closed when Redis is unavailable', async () => {
    mocks.checkIPRateLimit.mockRejectedValue(new Error('offline'))

    const response = await POST(request())

    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ error: 'Service temporarily unavailable.' })
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it('rejects a form that does not belong to the resolved site', async () => {
    mocks.find.mockResolvedValue({ docs: [{ id: 7, site: 2, fields: [], title: 'Other' }] })

    const response = await POST(request())

    expect(response.status).toBe(400)
    expect(mocks.preserveLegacyIdempotency).not.toHaveBeenCalled()
    expect(mocks.checkValidatedRateLimits).not.toHaveBeenCalled()
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it('validates Turnstile against the trusted request host, including a www domain', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-secret')
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'test-site-key')
    mocks.checkIPRateLimit.mockResolvedValue({ allowed: true, ipCount: 3, requiresChallenge: true })
    mocks.verifyTurnstile.mockResolvedValue(true)

    const response = await POST(request({ bodyOverrides: { turnstileToken: 'verified-token' } }))

    expect(response.status).toBe(202)
    expect(mocks.verifyTurnstile).toHaveBeenCalledWith(
      expect.objectContaining({
        expectedHosts: expect.arrayContaining(['wingsgo.vn', 'www.wingsgo.vn']),
        token: 'verified-token',
      }),
    )
  })

  it('validates, site-rate-limits, creates once and queues durable delivery', async () => {
    const response = await POST(request())

    expect(response.status).toBe(202)
    expect(mocks.checkValidatedRateLimits).toHaveBeenCalledWith({ formId: 7, siteCode: 'wingsgo' })
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'form-submissions',
        data: expect.objectContaining({ deliveryStatus: 'pending', form: 7, site: 1 }),
        overrideAccess: true,
      }),
    )
    expect(mocks.create.mock.calls[0][0].data.idempotencyKey).toMatch(/^[a-f0-9]{64}$/)
    expect(mocks.jobsQueue).toHaveBeenCalledWith(
      expect.objectContaining({
        queue: 'lead-notifications',
        task: 'sendLeadNotification',
      }),
    )
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ deliveryStatus: 'queued' }),
        id: 99,
      }),
    )
  })

  it('accepts normalized enquiry context without mixing it into customer submission fields', async () => {
    mocks.find.mockResolvedValueOnce({
      docs: [{ fields: [{ blockType: 'text', name: 'name', required: true }], id: 7, site: 1, title: 'Contact' }],
    }).mockResolvedValueOnce({
      docs: [{ id: 42, site: 1, slug: 'sapa-trek-and-market', _status: 'published' }],
    })
    const response = await POST(
      request({
        bodyOverrides: {
          context: {
            discovery: { destination: 'sapa', duration: 'multi-day', style: 'culture' },
            source: 'journeys',
            tourId: '42',
            tourSlug: 'sapa-trek-and-market',
          },
        },
      }),
    )

    expect(response.status).toBe(202)
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          enquiryContext: {
            discovery: { destination: 'sapa', duration: 'multi-day', style: 'culture' },
            source: 'journeys',
            tourId: '42',
            tourSlug: 'sapa-trek-and-market',
          },
          submissionData: [{ field: 'name', value: 'Alice' }],
        }),
      }),
    )
  })

  it('fails closed for WingsGroup without consent and never persists a forged site/source context', async () => {
    mocks.getCurrentSite.mockResolvedValue({
      code: 'wings-group',
      id: 9,
      primaryDomain: 'wingsgroup.vn',
    })
    mocks.find.mockImplementation(async ({ collection }: { collection: string }) =>
      collection === 'site-settings'
        ? {
            docs: [
              {
                site: 9,
                wingsGroupV3: {
                  enabled: true,
                  privacy: {
                    approvalReference: 'privacy-approval-2026-08-14',
                    approvalState: 'approved',
                    consentEvidenceReference: 'consent-evidence-2026-08-14',
                    consentRequired: true,
                    consentVersion: 'wingsgroup-contact-v1',
                    dataSubjectContact: 'info@doicanhviet.com',
                    dataSubjectRightsEvidence: 'rights-evidence-2026-08-14',
                    dataSubjectRightsStatement: 'Legal-owner supplied rights statement.',
                    interBranchTransferAllowed: true,
                    policyRouteEn: '/en/chinh-sach-bao-mat',
                    policyRouteVi: '/chinh-sach-bao-mat',
                    policyVersion: 'wingsgroup-privacy-v1',
                    retentionMonths: 24,
                  },
                },
              },
            ],
          }
        : {
            docs: [
              {
                fields: [
                  { blockType: 'text', label: 'Name', name: 'name', required: true },
                  { blockType: 'email', label: 'Email', name: 'email', required: false },
                  { blockType: 'textarea', label: 'Need', name: 'message', required: true },
                ],
                id: 7,
                site: 9,
                title: 'WingsGroup Contact',
              },
            ],
          },
    )

    const response = await POST(
      request({
        bodyOverrides: {
          context: { source: 'forged-client-source' },
          submissionData: [
            { field: 'name', value: 'Alice' },
            { field: 'message', value: 'Private consultation need' },
          ],
        },
        host: 'wingsgroup.vn',
      }),
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'Invalid submission.' })
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it('persists trusted WingsGroup locale/path and server consent time without PII in audit logs', async () => {
    const consoleInfo = vi.spyOn(console, 'info').mockImplementation(() => undefined)
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mocks.getCurrentSite.mockResolvedValue({
      code: 'wings-group',
      id: 9,
      primaryDomain: 'wingsgroup.vn',
    })
    mocks.getCurrentLocale.mockResolvedValue('en')
    mocks.find.mockImplementation(async ({ collection }: { collection: string }) =>
      collection === 'site-settings'
        ? {
            docs: [
              {
                site: 9,
                wingsGroupV3: {
                  consultationChannels: [{ key: 'zalo', state: 'unconfigured' }],
                  enabled: true,
                  privacy: {
                    approvalReference: 'privacy-approval-2026-08-14',
                    approvalState: 'approved',
                    consentEvidenceReference: 'consent-evidence-2026-08-14',
                    consentRequired: true,
                    consentVersion: 'wingsgroup-contact-v1',
                    dataSubjectContact: 'info@doicanhviet.com',
                    dataSubjectRightsEvidence: 'rights-evidence-2026-08-14',
                    dataSubjectRightsStatement: 'Legal-owner supplied rights statement.',
                    interBranchTransferAllowed: true,
                    policyRouteEn: '/en/chinh-sach-bao-mat',
                    policyRouteVi: '/chinh-sach-bao-mat',
                    policyVersion: 'wingsgroup-privacy-v1',
                    retentionMonths: 24,
                  },
                },
              },
            ],
          }
        : {
            docs: [
              {
                fields: [
                  { blockType: 'text', label: 'Name', name: 'name', required: true },
                  { blockType: 'email', label: 'Email', name: 'email', required: false },
                  { blockType: 'textarea', label: 'Need', name: 'message', required: true },
                ],
                id: 7,
                site: 9,
                title: 'WingsGroup Contact',
              },
            ],
          },
    )

    const response = await POST(
      request({
        bodyOverrides: {
          context: { source: 'forged-client-source' },
          leadContract: {
            consent: true,
            consentVersion: 'wingsgroup-contact-v1',
            preferredChannel: 'zalo',
          },
          submissionData: [
            { field: 'name', value: 'Alice Private' },
            { field: 'email', value: 'alice@example.com' },
            { field: 'message', value: 'Private consultation need' },
          ],
        },
        host: 'wingsgroup.vn',
        referer: 'https://wingsgroup.vn/en/lien-he',
      }),
    )

    expect(response.status).toBe(202)
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          enquiryContext: {
            discovery: undefined,
            tourId: undefined,
            tourSlug: undefined,
          },
          site: 9,
          submissionData: [
            { field: 'name', value: 'Alice Private' },
            { field: 'email', value: 'alice@example.com' },
            { field: 'message', value: 'Private consultation need' },
          ],
          wingsGroupLead: expect.objectContaining({
            consentVersion: 'wingsgroup-contact-v1',
            locale: 'en',
            preferredChannel: 'zalo',
            sourcePath: '/lien-he',
          }),
        }),
      }),
    )
    const governance = mocks.create.mock.calls[0]?.[0]?.data.wingsGroupLead as {
      consentedAt: string
      retentionUntil: string
    }
    expect(governance.consentedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(governance.retentionUntil).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(JSON.stringify([...consoleInfo.mock.calls, ...consoleWarn.mock.calls])).not.toMatch(
      /Alice Private|Private consultation need/,
    )
    consoleInfo.mockRestore()
    consoleWarn.mockRestore()
  })

  it('persists the same-origin public form route and ignores forged source assertions', async () => {
    mocks.getCurrentSite.mockResolvedValue({
      additionalDomains: [{ domain: 'www.wingsgroup.vn' }],
      code: 'wings-group',
      id: 9,
      primaryDomain: 'wingsgroup.vn',
    })
    mocks.getCurrentLocale.mockResolvedValue('vi')
    mocks.find.mockImplementation(async ({ collection }: { collection: string }) =>
      collection === 'site-settings'
        ? {
            docs: [
              {
                site: 9,
                wingsGroupV3: {
                  enabled: true,
                  privacy: {
                    approvalReference: 'privacy-approval-2026-08-14',
                    approvalState: 'approved',
                    consentEvidenceReference: 'consent-evidence-2026-08-14',
                    consentRequired: true,
                    consentVersion: 'wingsgroup-contact-v1',
                    dataSubjectContact: 'info@doicanhviet.com',
                    dataSubjectRightsEvidence: 'rights-evidence-2026-08-14',
                    dataSubjectRightsStatement: 'Legal-owner supplied rights statement.',
                    interBranchTransferAllowed: true,
                    policyRouteEn: '/en/chinh-sach-bao-mat',
                    policyRouteVi: '/chinh-sach-bao-mat',
                    policyVersion: 'wingsgroup-privacy-v1',
                    retentionMonths: 24,
                  },
                },
              },
            ],
          }
        : {
            docs: [
              {
                fields: [
                  { blockType: 'text', label: 'Name', name: 'name', required: true },
                  { blockType: 'email', label: 'Email', name: 'email', required: false },
                  { blockType: 'textarea', label: 'Need', name: 'message', required: true },
                ],
                id: 7,
                site: 9,
                title: 'WingsGroup Contact',
              },
            ],
          },
    )

    const cases = [
      { expected: '/lien-he', referer: 'https://wingsgroup.vn/lien-he' },
      { expected: '/', referer: 'https://attacker.example/lien-he' },
      { expected: '/', referer: 'https://wingsgroup.vn/wingsgo/lien-he' },
      { expected: '/', referer: 'https://wingsgroup.vn/en/lien-he' },
      { expected: '/', referer: 'https://wingsgroup.vn/api/lead-submissions' },
      { expected: '/', referer: 'malformed-referer' },
    ]

    for (const { expected, referer } of cases) {
      mocks.create.mockClear()
      const response = await POST(
        request({
          bodyOverrides: {
            context: { source: 'forged-client-source' },
            leadContract: {
              consent: true,
              consentVersion: 'wingsgroup-contact-v1',
            },
            submissionData: [
              { field: 'name', value: 'Alice' },
              { field: 'email', value: 'alice@example.com' },
              { field: 'message', value: 'Consultation request' },
            ],
          },
          host: 'wingsgroup.vn',
          referer,
        }),
      )

      expect(response.status, referer).toBe(202)
      expect(mocks.create.mock.calls.at(-1)?.[0]?.data.wingsGroupLead.sourcePath, referer).toBe(
        expected,
      )
    }
  })

  it('does not expose or persist WingsGroup leads while privacy approval is pending', async () => {
    vi.stubEnv('LEAD_DELIVERY_REQUIRED', 'true')
    mocks.getCurrentSite.mockResolvedValue({
      code: 'wings-group',
      id: 9,
      primaryDomain: 'wingsgroup.vn',
    })
    mocks.find.mockImplementation(async ({ collection }: { collection: string }) =>
      collection === 'site-settings'
        ? {
            docs: [
              {
                site: 9,
                wingsGroupV3: {
                  enabled: true,
                  privacy: {
                    approvalReference: null,
                    approvalState: 'pending',
                    consentEvidenceReference: null,
                    consentRequired: true,
                    consentVersion: 'wingsgroup-contact-v1',
                    dataSubjectContact: 'info@doicanhviet.com',
                    dataSubjectRightsEvidence: null,
                    dataSubjectRightsStatement: null,
                    interBranchTransferAllowed: true,
                    policyRouteEn: '/en/chinh-sach-bao-mat',
                    policyRouteVi: '/chinh-sach-bao-mat',
                    policyVersion: 'wingsgroup-privacy-v1',
                    retentionMonths: 24,
                  },
                },
              },
            ],
          }
        : {
            docs: [
              {
                fields: [
                  { blockType: 'text', label: 'Name', name: 'name', required: true },
                  { blockType: 'textarea', label: 'Need', name: 'message', required: true },
                ],
                id: 7,
                site: 9,
                title: 'WingsGroup Contact',
              },
            ],
          },
    )

    const publicConfig = await GET(request({ host: 'wingsgroup.vn' }))
    expect(publicConfig.status).toBe(200)
    expect(await publicConfig.json()).toMatchObject({
      available: false,
      reason: 'configuration-unavailable',
    })

    const response = await POST(
      request({
        bodyOverrides: {
          leadContract: {
            consent: true,
            consentVersion: 'wingsgroup-contact-v1',
          },
          submissionData: [
            { field: 'name', value: 'Alice' },
            { field: 'message', value: 'Consultation request' },
          ],
        },
        host: 'wingsgroup.vn',
      }),
    )

    expect(response.status).toBe(503)
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it('returns only fail-closed public consultation-channel state for WingsGroup', async () => {
    mocks.getCurrentSite.mockResolvedValue({
      code: 'wings-group',
      id: 9,
      primaryDomain: 'wingsgroup.vn',
    })
    mocks.getCurrentLocale.mockResolvedValue('vi')
    mocks.find.mockResolvedValue({
      docs: [
        {
          site: 9,
          wingsGroupV3: {
            consultationChannels: [
              { key: 'zalo', state: 'unconfigured' },
              {
                key: 'whatsapp',
                owner: 'Operations',
                sla: '4 business hours',
                state: 'approved',
                trackingReference: 'tracking-proof',
                url: 'https://example.com/whatsapp',
              },
              { key: 'messenger', state: 'disabled' },
            ],
            enabled: true,
            privacy: {
              approvalReference: 'privacy-approval-2026-08-14',
              approvalState: 'approved',
              consentEvidenceReference: 'consent-evidence-2026-08-14',
              consentRequired: true,
              consentVersion: 'wingsgroup-contact-v1',
              dataSubjectContact: 'info@doicanhviet.com',
              dataSubjectRightsEvidence: 'rights-evidence-2026-08-14',
              dataSubjectRightsStatement: 'Legal-owner supplied rights statement.',
              interBranchTransferAllowed: true,
              policyRouteEn: '/en/chinh-sach-bao-mat',
              policyRouteVi: '/chinh-sach-bao-mat',
              policyVersion: 'wingsgroup-privacy-v1',
              retentionMonths: 24,
            },
          },
        },
      ],
    })

    const response = await GET(request({ host: 'wingsgroup.vn' }))
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.channels).toEqual([
      { key: 'zalo', label: 'Zalo OA', state: 'pending-update' },
      {
        href: 'https://example.com/whatsapp',
        key: 'whatsapp',
        label: 'WhatsApp',
        state: 'approved',
      },
      { key: 'callback', label: 'Chuyên viên gọi lại', state: 'pending-update' },
    ])
    expect(JSON.stringify(body)).not.toContain('messenger')
  })

  it('rejects malformed or extended enquiry context before resolving a site', async () => {
    const response = await POST(
      request({
        bodyOverrides: {
          context: {
            discovery: { destination: 'Sa Pa!' },
            privileged: true,
          },
        },
      }),
    )

    expect(response.status).toBe(400)
    expect(mocks.getCurrentSite).not.toHaveBeenCalled()
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it('returns the generic accepted response for a duplicate idempotency key without creating twice', async () => {
    mocks.findSaved.mockResolvedValue({ docs: [{ id: 99 }] })

    const response = await POST(request())

    expect(response.status).toBe(202)
    expect(await response.json()).toEqual({ status: 'accepted' })
    expect(mocks.create).not.toHaveBeenCalled()
    expect(mocks.jobsQueue).not.toHaveBeenCalled()
  })

  it.each(['/plan-your-trip', '/contact-us'])('queues one WingSide notification on replay from %s', async (path) => {
    mocks.getCurrentSite.mockResolvedValue({ code: 'wing-side', id: 3, primaryDomain: 'wingside.vn' })
    mocks.getCurrentPublicPathname.mockResolvedValue(path)
    mocks.getCurrentLocale.mockResolvedValue('en')
    mocks.find.mockImplementation(async ({ collection }: { collection: string }) => ({
      docs: collection === 'tour-products'
        ? [{ id: 69, site: 3, slug: 'north-to-south', _status: 'published' }]
        : [{ id: 7, site: 3, fields: [{ blockType: 'text', name: 'message', required: true }] }],
    }))
    const context = {
      tourId: '69', tourSlug: 'north-to-south', intent: 'request-quote', source: 'journeys',
      discovery: { destination: 'hanoi', type: 'private' },
    }
    const submissionData = [{ field: 'message', value: 'Please suggest a route.' }]
    const args = { host: 'wingside.vn', referer: `https://wingside.vn${path}`, bodyOverrides: { context, submissionData } }
    expect((await POST(request(args))).status).toBe(202)
    mocks.findSaved.mockResolvedValueOnce({ docs: [{ id: 99 }] })
    expect((await POST(request(args))).status).toBe(202)
    expect(mocks.create).toHaveBeenCalledTimes(1)
    expect(mocks.create.mock.calls[0][0].data).toMatchObject({ site: 3, form: 7, enquiryContext: context, submissionData })
    expect(mocks.jobsQueue).toHaveBeenCalledTimes(1)
  })

  it('does not report success while the first request is still saving', async () => {
    mocks.preserveLegacyIdempotency.mockResolvedValue(true)
    const response = await POST(request())
    expect(response.status).toBe(409)
    expect(mocks.create).not.toHaveBeenCalled()
    expect(mocks.jobsQueue).not.toHaveBeenCalled()
  })

  it('recognizes a completed replay during a Redis outage and before context checks', async () => {
    mocks.findSaved.mockResolvedValue({ docs: [{ id: 99 }] })
    mocks.preserveLegacyIdempotency.mockRejectedValue(new Error('Redis offline'))
    mocks.checkIPRateLimit.mockRejectedValue(new Error('Redis offline'))
    const response = await POST(request({ bodyOverrides: {
      context: { tourId: '42', departureId: '10', intent: 'hold-seat' },
    } }))
    expect(response.status).toBe(202)
    expect(mocks.checkIPRateLimit).toHaveBeenCalledOnce()
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it('acknowledges a lost commit response only after fresh scoped DB evidence', async () => {
    mocks.create.mockRejectedValueOnce(new Error('Commit response lost'))
    mocks.findSaved.mockResolvedValueOnce({ docs: [] }).mockResolvedValueOnce({ docs: [{ id: 99 }] })
    const response = await POST(request())
    expect(response.status).toBe(202)
    expect(mocks.create).toHaveBeenCalledTimes(1)
    expect(mocks.jobsQueue).not.toHaveBeenCalled()
    expect(mocks.findSaved).toHaveBeenCalledTimes(2)
    expect(mocks.findSaved.mock.calls[1][0]).not.toHaveProperty('req')
  })

  it('fails closed when the legacy lookup is indeterminate', async () => {
    mocks.preserveLegacyIdempotency.mockRejectedValueOnce(new Error('Redis unavailable'))
    expect((await POST(request())).status).toBe(503)
    expect(mocks.create).not.toHaveBeenCalled()
  })

  it.each([false, true])('does not acknowledge a failed create without DB evidence (read fails: %s)', async (readFails) => {
    mocks.create.mockRejectedValueOnce(new Error('Create failed'))
    if (readFails) mocks.findSaved.mockResolvedValueOnce({ docs: [] }).mockRejectedValueOnce(new Error('DB unavailable'))
    expect((await POST(request())).status).toBe(503)
    expect(mocks.jobsQueue).not.toHaveBeenCalled()
  })

  it('persists private reconciliation state after bounded queue retries fail', async () => {
    mocks.jobsQueue.mockRejectedValue(new Error('queue offline'))

    const response = await POST(request())

    expect(response.status).toBe(202)
    expect(mocks.jobsQueue).toHaveBeenCalledTimes(3)
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          deliveryErrorCode: 'queue_unavailable',
          deliveryStatus: 'queue_failed',
        }),
        id: 99,
      }),
    )
  })

  it('keeps trusted host and form ownership scoped to each site with a public form route', async () => {
    for (const site of sitesWithForms) {
      vi.clearAllMocks()
      const host = site.hosts[0] || site.primaryDomain
      const currentSite = {
        additionalDomains: (
          site.additionalDomains ||
          site.hosts.filter((candidate) => candidate !== site.primaryDomain)
        ).map((domain) => ({ domain })),
        code: site.name,
        id: site.id || 1,
        primaryDomain: site.primaryDomain,
      }

      mocks.getCurrentSite.mockResolvedValue(currentSite)
      mocks.getPayload.mockResolvedValue({
        create: mocks.create,
        find,
        jobs: { queue: mocks.jobsQueue },
        logger: { error: vi.fn() },
        update: mocks.update,
      })
      mocks.checkIPRateLimit.mockResolvedValue({
        allowed: true,
        ipCount: 1,
        requiresChallenge: false,
      })
      mocks.checkValidatedRateLimits.mockResolvedValue({ allowed: true, formCount: 1, ipCount: 1 })
      const formResult = {
        docs: [
          {
            fields: [
              { blockType: 'text', label: 'Name', name: 'name', required: true },
              ...(site.name === 'wings-group'
                ? [
                    { blockType: 'email', label: 'Email', name: 'email', required: false },
                    { blockType: 'textarea', label: 'Need', name: 'message', required: true },
                  ]
                : []),
            ],
            id: 7,
            site: currentSite.id,
            title: `${site.name} Contact`,
          },
        ],
      }
      mocks.find.mockImplementation(async ({ collection }: { collection: string }) =>
        collection === 'site-settings'
          ? {
              docs: [
                {
                  site: currentSite.id,
                  wingsGroupV3: {
                    enabled: true,
                    privacy: {
                      approvalReference: 'privacy-approval-2026-08-14',
                      approvalState: 'approved',
                      consentEvidenceReference: 'consent-evidence-2026-08-14',
                      consentRequired: true,
                      consentVersion: 'wingsgroup-contact-v1',
                      dataSubjectContact: 'info@doicanhviet.com',
                      dataSubjectRightsEvidence: 'rights-evidence-2026-08-14',
                      dataSubjectRightsStatement: 'Legal-owner supplied rights statement.',
                      interBranchTransferAllowed: true,
                      policyRouteEn: '/en/chinh-sach-bao-mat',
                      policyRouteVi: '/chinh-sach-bao-mat',
                      policyVersion: 'wingsgroup-privacy-v1',
                      retentionMonths: 24,
                    },
                  },
                },
              ],
            }
          : formResult,
      )
      mocks.preserveLegacyIdempotency.mockResolvedValue(false)
      mocks.update.mockResolvedValue({ id: 99 })
      mocks.create.mockResolvedValue({ id: 99 })
      mocks.jobsQueue.mockResolvedValue({ id: 100 })

      const response = await POST(
        request({
          bodyOverrides:
            site.name === 'wings-group'
              ? {
                  leadContract: {
                    consent: true,
                    consentVersion: 'wingsgroup-contact-v1',
                  },
                  submissionData: [
                    { field: 'name', value: 'Alice' },
                    { field: 'email', value: 'alice@example.com' },
                    { field: 'message', value: 'Consultation request' },
                  ],
                }
              : {},
          host,
        }),
      )

      expect(response.status, `${site.name} status`).toBe(202)
      expect(mocks.find).toHaveBeenCalledWith(
        expect.objectContaining({
          collection: 'forms',
          where: {
            and: [{ id: { equals: 7 } }, { site: { equals: currentSite.id } }],
          },
        }),
      )
      expect(mocks.checkValidatedRateLimits).toHaveBeenCalledWith({
        formId: 7,
        siteCode: currentSite.code,
      })
      expect(mocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          collection: 'form-submissions',
          data: expect.objectContaining({ form: 7, site: currentSite.id }),
        }),
      )
    }
  })

  it('builds Turnstile expected hosts from the resolved site inventory for subdomain and alternate-domain sites', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-secret')
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'test-site-key')

    const sampleSites = sitesWithForms.filter((site) =>
      ['wings-go', 'wings-care', 'wings-plus'].includes(site.name),
    )

    for (const site of sampleSites) {
      vi.clearAllMocks()
      const host = site.hosts[0] || site.primaryDomain
      const currentSite = {
        additionalDomains: (
          site.additionalDomains ||
          site.hosts.filter((candidate) => candidate !== site.primaryDomain)
        ).map((domain) => ({ domain })),
        code: site.name,
        id: site.id || 1,
        primaryDomain: site.primaryDomain,
      }

      mocks.getCurrentSite.mockResolvedValue(currentSite)
      mocks.getPayload.mockResolvedValue({
        create: mocks.create,
        find,
        jobs: { queue: mocks.jobsQueue },
        logger: { error: vi.fn() },
        update: mocks.update,
      })
      mocks.checkIPRateLimit.mockResolvedValue({
        allowed: true,
        ipCount: 3,
        requiresChallenge: true,
      })
      mocks.checkValidatedRateLimits.mockResolvedValue({ allowed: true, formCount: 1, ipCount: 1 })
      mocks.find.mockResolvedValue({
        docs: [
          {
            fields: [{ blockType: 'text', label: 'Name', name: 'name', required: true }],
            id: 7,
            site: currentSite.id,
            title: `${site.name} Contact`,
          },
        ],
      })
      mocks.preserveLegacyIdempotency.mockResolvedValue(false)
      mocks.update.mockResolvedValue({ id: 99 })
      mocks.create.mockResolvedValue({ id: 99 })
      mocks.jobsQueue.mockResolvedValue({ id: 100 })
      mocks.verifyTurnstile.mockResolvedValue(true)

      const response = await POST(
        request({
          bodyOverrides: { turnstileToken: 'verified-token' },
          host,
        }),
      )

      expect(response.status, `${site.name} turnstile status`).toBe(202)
      expect(mocks.verifyTurnstile).toHaveBeenCalledWith(
        expect.objectContaining({
          expectedHosts: expect.arrayContaining(site.hosts),
          token: 'verified-token',
        }),
      )
    }
  })

  it('correctly resolves and validates requested English locale for GET config and POST submissions', async () => {
    configureWingsGroupContactTest()

    // 1. GET with locale=en query parameter
    const enGet = await GET(
      new Request('https://wingsgroup.vn/api/lead-submissions?locale=en', {
        headers: new Headers({
          'x-client-ip': '198.51.100.10',
          'x-site-context-source': 'proxy',
          'x-site-host': 'wingsgroup.vn',
        }),
      }),
    )
    expect(enGet.status).toBe(200)
    const enConfig = await enGet.json()
    expect(enConfig.consentCopy).toContain('WingsGroup')
    expect(enConfig.policyHref).toBe('/en/chinh-sach-bao-mat')

    // 2. POST with locale: 'en' in submission payload
    const enPost = await POST(
      request({
        bodyOverrides: {
          leadContract: {
            consent: true,
            consentVersion: 'wingsgroup-contact-v1',
          },
          locale: 'en',
          submissionData: [
            { field: 'full-name', value: 'John Doe' },
            { field: 'email', value: 'john@example.com' },
            { field: 'brief', value: 'English consultation request' },
          ],
        },
        host: 'wingsgroup.vn',
      }),
    )
    expect(enPost.status).toBe(202)
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          wingsGroupLead: expect.objectContaining({
            locale: 'en',
          }),
        }),
      }),
    )

    // 3. GET with invalid locale rejects with 400
    const invalidGet = await GET(
      new Request('https://wingsgroup.vn/api/lead-submissions?locale=invalid_locale', {
        headers: new Headers({
          'x-client-ip': '198.51.100.10',
          'x-site-context-source': 'proxy',
          'x-site-host': 'wingsgroup.vn',
        }),
      }),
    )
    expect(invalidGet.status).toBe(400)

    // 4. POST with invalid locale rejects with 400
    const invalidPost = await POST(
      request({
        bodyOverrides: {
          locale: 'invalid_locale',
        },
        host: 'wingsgroup.vn',
      }),
    )
    expect(invalidPost.status).toBe(400)
  })

  it('enforces legacy required checkbox name consent with governed leadContract and persists locale en', async () => {
    configureWingsGroupContactTest({ includeLegacyConsentField: true })

    // 1. Missing legacy consent checkbox field -> 400
    const missingLegacyConsent = await POST(
      request({
        bodyOverrides: {
          leadContract: {
            consent: true,
            consentVersion: 'wingsgroup-contact-v1',
          },
          locale: 'en',
          submissionData: [
            { field: 'full-name', value: 'Alice' },
            { field: 'email', value: 'alice@example.com' },
            { field: 'brief', value: 'English consultation request' },
          ],
        },
        host: 'wingsgroup.vn',
      }),
    )
    expect(missingLegacyConsent.status).toBe(400)
    expect(mocks.create).not.toHaveBeenCalled()

    // 2. Legacy consent checkbox field false -> 400
    const falseLegacyConsent = await POST(
      request({
        bodyOverrides: {
          leadContract: {
            consent: true,
            consentVersion: 'wingsgroup-contact-v1',
          },
          locale: 'en',
          submissionData: [
            { field: 'full-name', value: 'Alice' },
            { field: 'email', value: 'alice@example.com' },
            { field: 'brief', value: 'English consultation request' },
            { field: 'consent', value: false },
          ],
        },
        host: 'wingsgroup.vn',
      }),
    )
    expect(falseLegacyConsent.status).toBe(400)
    expect(mocks.create).not.toHaveBeenCalled()

    // 3. Legacy consent true + valid governed leadContract -> 202 and governance locale en stored
    const validLegacyAndGovernedConsent = await POST(
      request({
        bodyOverrides: {
          leadContract: {
            consent: true,
            consentVersion: 'wingsgroup-contact-v1',
          },
          locale: 'en',
          submissionData: [
            { field: 'full-name', value: 'Alice' },
            { field: 'email', value: 'alice@example.com' },
            { field: 'brief', value: 'English consultation request' },
            { field: 'consent', value: true },
          ],
        },
        host: 'wingsgroup.vn',
      }),
    )
    expect(validLegacyAndGovernedConsent.status).toBe(202)
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          site: 9,
          submissionData: expect.arrayContaining([
            { field: 'full-name', value: 'Alice' },
            { field: 'consent', value: 'true' },
          ]),
          wingsGroupLead: expect.objectContaining({
            consentVersion: 'wingsgroup-contact-v1',
            locale: 'en',
          }),
        }),
      }),
    )
    const createdCall = mocks.create.mock.calls[0]?.[0]?.data.wingsGroupLead as {
      consentVersion: string
      locale: string
    }
    expect(createdCall.locale).toBe('en')
    expect(createdCall.consentVersion).toBe('wingsgroup-contact-v1')
  })
})
