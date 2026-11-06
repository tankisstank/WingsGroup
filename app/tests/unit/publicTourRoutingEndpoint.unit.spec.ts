import { webcrypto } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTrustedSiteContextHeaders } from '@/utilities/siteDomains'
import { createPublicTourLookupHeaders, publicTourResolverURL } from '@/tours/publicTourRouteTransport'

const mocks = vi.hoisted(() => ({
  getPayload: vi.fn(),
  resolve: vi.fn(),
  getRedirects: vi.fn(),
}))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: mocks.getPayload }))
vi.mock('@/tours/publicTourRoute', () => ({ resolvePublicTourRoute: mocks.resolve }))
vi.mock('@/utilities/getRedirects', () => ({ getCachedRedirects: mocks.getRedirects }))
vi.mock('@/utilities/getDocument', () => ({ getCachedDocument: vi.fn() }))

import { GET, HEAD } from '@/app/(payload)/api/internal-public-tour-route/route'
import { PayloadRedirects } from '@/components/PayloadRedirects'

beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto)
  vi.stubEnv('SITE_CONTEXT_SECRET', 'routing-endpoint-test')
  vi.stubEnv('PORT', '3199')
  mocks.getPayload.mockReset().mockResolvedValue({})
  mocks.resolve.mockReset().mockResolvedValue({ action: 'none' })
  mocks.getRedirects.mockReset()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const signedRequest = async () => {
  const frontend = await createTrustedSiteContextHeaders(new Headers(), {
    host: 'wingsgo.vn', publicPath: '/tour/old', requestID: 'endpoint-test',
  })
  return new Request(publicTourResolverURL(), { headers: await createPublicTourLookupHeaders(frontend) })
}

describe('publicTourRouting internal handler and render redirect exclusion', () => {
  it('denies direct unsigned calls and HEAD without initializing Payload', async () => {
    expect((await GET(new Request(publicTourResolverURL()))).status).toBe(403)
    expect(HEAD().status).toBe(405)
    expect(mocks.getPayload).not.toHaveBeenCalled()
  })

  it('authenticates a single read-only decision and refuses replay', async () => {
    const request = await signedRequest()
    const response = await GET(request)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual({ action: 'none' })
    expect((await GET(request)).status).toBe(403)
    expect(mocks.resolve).toHaveBeenCalledTimes(1)
  })

  it('turns initialization and DB failures into no-store 503 without private errors', async () => {
    mocks.resolve.mockRejectedValueOnce(new Error('private database credentials'))
    const response = await GET(await signedRequest())
    expect(response.status).toBe(503)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.text()).toBe('')
  })

  it.each(['/tour/old', '/en/tour/old', '/wing-side/it/tour/old', '/tour/n--x', '/tour/UPPER', '/wingsgo/vi/tour/UPPER'])('never reapplies rejected global redirects while rendering %s', async (url) => {
    mocks.getRedirects.mockReturnValue(async () => [{ from: url, to: { url: 'https://evil.test' } }])
    expect(await PayloadRedirects({ disableNotFound: true, url })).toBeNull()
    await expect(PayloadRedirects({ url })).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
    expect(mocks.getRedirects).not.toHaveBeenCalled()
  })

  it.each(['/about', '/tour/marketing/detail'])('retains the generic redirect component for unrelated path %s', async (url) => {
    mocks.getRedirects.mockReturnValue(async () => [])
    expect(await PayloadRedirects({ disableNotFound: true, url })).toBeNull()
    expect(mocks.getRedirects).toHaveBeenCalledTimes(1)
  })
})
