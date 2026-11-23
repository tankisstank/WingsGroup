import { describe, expect, it, vi } from 'vitest'
import { APIError, type JSONField, type PayloadRequest } from 'payload'
import { homepageDeparturePolicyField, validateHomepageDeparturePolicySettings } from '@/fields/homepageDeparturePolicy'
import { SiteSettings } from '@/collections/SiteSettings'

const policy = {
  version: 1,
  routes: [{ key: 'combined', labelVi: 'Tuyến thử', labelEn: 'QA route', minimumWorkingDays: 7, markets: [], tourProductIDs: [2] }],
  calendars: [],
}
const request = (siteCode = 'wings-go', productSite = 1) => ({
  user: { id: 3, role: 'editor', sites: [1] },
  payload: {
    findByID: vi.fn(async ({ collection }: { collection: string }): Promise<Record<string, unknown>> => collection === 'sites'
      ? { id: 1, code: siteCode }
      : { id: 2, site: productSite }),
  },
})
const runHook = (data: Record<string, unknown>, originalDoc: Record<string, unknown>, req: ReturnType<typeof request>) =>
  validateHomepageDeparturePolicySettings({ data, originalDoc, req } as unknown as Parameters<typeof validateHomepageDeparturePolicySettings>[0])

describe('US094 SiteSettings trust boundary', () => {
  it('hides policy metadata from anonymous field reads', () => {
    const field = homepageDeparturePolicyField as JSONField
    expect(field.access!.read!({ req: { user: null } as PayloadRequest })).toBe(false)
    expect(field.access!.read!({ req: { user: { id: 1 } } as PayloadRequest })).toBe(true)
  })
  it('validates effective original site during partial policy updates', async () => {
    const req = request()
    const data = { homepageDeparturePolicy: policy }
    await expect(runHook(data, { site: 1 }, req)).resolves.toEqual(data)
    expect(req.payload.findByID).toHaveBeenCalledWith(expect.objectContaining({ collection: 'tour-products', overrideAccess: false, req }))
  })
  it('rejects non-WingsGo site, foreign product, and non-existing product', async () => {
    await expect(runHook({ homepageDeparturePolicy: policy }, { site: 1 }, request('wing-side'))).rejects.toThrow()
    await expect(runHook({ homepageDeparturePolicy: policy }, { site: 1 }, request('wings-go', 2))).rejects.toThrow()
    const req = request()
    req.payload.findByID.mockImplementation(async ({ collection }) => {
      if (collection === 'tour-products') throw new Error('missing')
      return { id: 1, code: 'wings-go' }
    })
    await expect(runHook({ homepageDeparturePolicy: policy }, { site: 1 }, req)).rejects.toThrow()
  })
  it('returns client validation errors while preserving unexpected database failures', async () => {
    const req = request()
    const outage = new Error('database unavailable')
    req.payload.findByID.mockImplementation(async ({ collection }) => {
      if (collection === 'tour-products') throw outage
      return { id: 1, code: 'wings-go' }
    })
    await expect(runHook({ homepageDeparturePolicy: policy }, { site: 1 }, req)).rejects.toBe(outage)
    req.payload.findByID.mockImplementation(async ({ collection }) => {
      if (collection === 'tour-products') throw new APIError('not found', 404)
      return { id: 1, code: 'wings-go' }
    })
    await expect(runHook({ homepageDeparturePolicy: policy }, { site: 1 }, req)).rejects.toMatchObject({ status: 400 })
  })
  it('does not touch settings with no policy', async () => {
    const req = request()
    await expect(runHook({ tagline: 'unchanged' }, { site: 2 }, req)).resolves.toEqual({ tagline: 'unchanged' })
    expect(req.payload.findByID).not.toHaveBeenCalled()
  })
  it('allows editor only own-site update and locks every pre-existing field', async () => {
    const req = request() as unknown as PayloadRequest
    const access = SiteSettings.access!
    expect(await access.create!({ req })).toBe(false)
    expect(await access.delete!({ req })).toBe(false)
    expect(await access.update!({ req })).toEqual({ site: { in: [1] } })
    for (const field of SiteSettings.fields) {
      if ('name' in field && field.name !== 'homepageDeparturePolicy') {
        const update = 'access' in field ? field.access?.update : undefined
        expect(update, field.name).toBeTypeOf('function')
        expect(await update!({ req }), field.name).toBe(false)
      }
    }
  })
})
