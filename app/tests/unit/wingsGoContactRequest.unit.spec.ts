import { describe, expect, it, vi } from 'vitest'
import type { Form } from '@/payload-types'
import { getWingsGoHoldForm, resolveWingsGoContactForm } from '@/lead-capture/wingsGoContactForm'
import { resolveDepartureLeadContext } from '@/lead-capture/departureLeadContext'
import { validateFieldsForForm } from '@/lead-capture/validation'
import { getLeadIdempotencyKey } from '@/lead-capture/redis'

const form = {
  id: 16,
  site: 1,
  fields: [
    { blockType: 'text', name: 'full-name', required: false },
    { blockType: 'text', name: 'phone', required: false },
    { blockType: 'email', name: 'email', required: true },
    { blockType: 'checkbox', name: 'consent', label: 'CMS consent', required: true },
  ],
} as Form
const tour = { id: 105, site: 1, slug: 'seoul', _status: 'published' }
const departure = {
  id: 201,
  site: 1,
  tourProduct: 105,
  _status: 'published',
  departureDate: '2027-05-19T17:00:00Z',
  verifiedAt: '2026-11-01T00:00:00Z',
  expiresAt: '2027-06-01T00:00:00Z',
  availabilityStatus: 'open',
  priceFrom: 12000000,
  currency: 'VND',
}
const context = { intent: 'hold-seat' as const, tourId: '105', departureId: '201', departureDate: '2027-05-20', guests: 4, source: 'schedule' }
const makePayload = (overrides: Record<string, unknown> = {}) => ({
  findByID: vi.fn(async ({ collection }: { collection: string }) => collection === 'tour-products' ? tour : { ...departure, ...overrides }),
  find: vi.fn(async () => ({ docs: [tour] })),
})

describe('US-077 WingsGo request form and context boundary', () => {
  it('binds replay keys to site, form and request content but not verification token', () => {
    const input = { formId: 16, idempotencyKey: 'us077-qa-request-0001', submissionData: [{ field: 'name', value: 'QA' }] }
    const key = getLeadIdempotencyKey(input, 1, 16)
    expect(getLeadIdempotencyKey({ ...input, turnstileToken: 'new-token' }, 1, 16)).toBe(key)
    expect(getLeadIdempotencyKey({ ...input, submissionData: [{ field: 'name', value: 'Changed' }] }, 1, 16)).not.toBe(key)
    expect(getLeadIdempotencyKey(input, 2, 16)).not.toBe(key)
    expect(getLeadIdempotencyKey(input, 1, 17)).not.toBe(key)
  })

  it('uses the published contact-page form only and rejects a cross-site form', async () => {
    const payload = {
      find: vi.fn(async () => ({ docs: [{ layout: [{ blockType: 'formBlock', form: 16 }] }] })),
      findByID: vi.fn(async () => form),
    }
    expect(await resolveWingsGoContactForm({ locale: 'vi', payload: payload as never, siteID: 1 })).toBe(form)
    expect(payload.find).toHaveBeenCalledWith(expect.objectContaining({
      draft: false,
      where: { and: [{ site: { equals: 1 } }, { pathname: { equals: '/lien-he' } }, { _status: { equals: 'published' } }] },
    }))
    expect(await resolveWingsGoContactForm({ locale: 'en', payload: payload as never, siteID: 2 })).toBeNull()
  })

  it('requires only contact details, guests and unchanged CMS consent for a seat request', () => {
    const compact = getWingsGoHoldForm(form)
    expect(compact.fields?.flatMap((field) => 'name' in field ? [field.name] : [])).toEqual(['full-name', 'phone', 'consent', 'guests'])
    const fields = [
      { field: 'full-name', value: 'QA' },
      { field: 'phone', value: '0903000222' },
      { field: 'guests', value: 4 },
      { field: 'consent', value: true },
    ]
    expect(validateFieldsForForm(compact, fields)).toHaveLength(4)
    expect(() => validateFieldsForForm(compact, fields.filter(({ field }) => field !== 'consent'))).toThrow()
    expect(() => validateFieldsForForm(form, fields)).toThrow()
    expect(form.fields?.find((field) => 'name' in field && field.name === 'email')).toMatchObject({ required: true })
    const fullPage = getWingsGoHoldForm(form, false)
    expect(validateFieldsForForm(fullPage, [...fields, { field: 'email', value: 'qa@example.invalid' }])).toHaveLength(5)
  })

  it('resolves the Vietnam day and preserves guests/source from the selected row', async () => {
    const payload = makePayload()
    const resolved = await resolveDepartureLeadContext({ context, payload: payload as never, siteID: 1 })
    expect(resolved).toMatchObject({ ...context, tourSlug: 'seoul' })
    expect(await resolveDepartureLeadContext({ context: { ...context, departureDate: '2027-05-19' }, payload: payload as never, siteID: 1 }))
      .toMatchObject({ departureDate: '2027-05-20' })
    expect(await resolveDepartureLeadContext({ context: { ...context, departureDate: '2027-05-21' }, payload: payload as never, siteID: 1 })).toBeNull()
  })

  it.each([
    { site: 2 },
    { _status: 'draft' },
    { availabilityStatus: 'sold-out' },
    { expiresAt: '2020-01-01T00:00:00Z' },
    { departureDate: '2020-01-01T00:00:00Z' },
    { priceFrom: null },
  ])('rejects an ineligible hold request: %j', async (override) => {
    expect(await resolveDepartureLeadContext({ context, payload: makePayload(override) as never, siteID: 1 })).toBeNull()
  })

  it('validates tour-only enquiries and does not allow a hold without a departure', async () => {
    const payload = makePayload()
    expect(await resolveDepartureLeadContext({ context: { tourId: '105', intent: 'inquiry' }, payload: payload as never, siteID: 1 }))
      .toMatchObject({ tourId: '105', tourSlug: 'seoul' })
    payload.find.mockResolvedValueOnce({ docs: [] })
    expect(await resolveDepartureLeadContext({ context: { tourId: '999', intent: 'inquiry' }, payload: payload as never, siteID: 1 })).toBeNull()
    expect(await resolveDepartureLeadContext({ context: { intent: 'hold-seat' }, payload: payload as never, siteID: 1 })).toBeNull()
  })
})
