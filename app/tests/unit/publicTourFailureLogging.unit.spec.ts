import { webcrypto } from 'node:crypto'
import { NextRequest } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getPayload: vi.fn(),
  resolve: vi.fn(),
}))

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: mocks.getPayload }))
vi.mock('@/tours/publicTourRoute', () => ({ resolvePublicTourRoute: mocks.resolve }))

import { GET } from '@/app/(payload)/api/internal-public-tour-route/route'
import { proxy } from '@/proxy'
import {
  boundedPublicTourRequestID,
  classifyPublicTourFailure,
} from '@/tours/publicTourFailure'
import { createTrustedSiteContextHeaders } from '@/utilities/siteDomains'
import {
  createPublicTourLookupHeaders,
  lookupPublicTourRoute,
  publicTourResolverURL,
} from '@/tours/publicTourRouteTransport'

let errorSpy: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto)
  vi.stubEnv('SITE_CONTEXT_SECRET', 'public-tour-failure-test-secret')
  vi.stubEnv('PORT', '3199')
  mocks.getPayload.mockReset().mockResolvedValue({})
  mocks.resolve.mockReset().mockResolvedValue({ action: 'none' })
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
  errorSpy.mockRestore()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const context = () => createTrustedSiteContextHeaders(new Headers(), {
  host: 'wingsgo.vn',
  publicPath: '/tour/old',
  requestID: 'failure-test',
})

const signedRequest = async (signal?: AbortSignal) => {
  const headers = await createPublicTourLookupHeaders(await context())
  return new Request(publicTourResolverURL(), { headers, signal })
}

const loggedReason = (): string => {
  const fields = errorSpy.mock.calls[0]?.[1]
  if (!fields || typeof fields !== 'object') throw new Error('Expected structured failure log')
  return String((fields as { reason?: unknown }).reason)
}

describe('public tour failure diagnostics', () => {
  it('keeps request IDs and unknown failures bounded', () => {
    const requestID = '9d7e6c2b-3f5a-4a1b-8c2d-1e0f9a8b7c6d'
    expect(boundedPublicTourRequestID(requestID)).toBe(requestID)
    expect(boundedPublicTourRequestID('cookie=private-secret')).toBe('unknown')
    expect(classifyPublicTourFailure(new Error('password=private; cookie=secret'))).toBe('lookup-failed')
  })

  it('classifies an internal resolver 403 without exposing its response', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 403 })))
    const failure = await lookupPublicTourRoute(await context()).catch((error: unknown) => error)

    expect(classifyPublicTourFailure(failure)).toBe('authentication-rejected')
    expect(JSON.stringify(failure)).not.toContain('private')
  })

  it('classifies the fixed AbortController timer as a deadline', async () => {
    const headers = await context()
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, options: RequestInit) => new Promise((_resolve, reject) => {
      options.signal?.addEventListener('abort', () => reject(new Error('abort sentinel')), { once: true })
    })))
    const failure = await lookupPublicTourRoute(headers).catch((error: unknown) => error)

    expect(classifyPublicTourFailure(failure)).toBe('deadline-exceeded')
  })

  it('classifies malformed resolver responses as invalid-response', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{not-json', {
      headers: { 'content-type': 'application/json' },
    })))
    const failure = await lookupPublicTourRoute(await context()).catch((error: unknown) => error)

    expect(classifyPublicTourFailure(failure)).toBe('invalid-response')
  })

  it('keeps programming TypeErrors unknown and classifies recognized wrapped causes', () => {
    expect(classifyPublicTourFailure(new TypeError('private programming failure'))).toBe('lookup-failed')
    expect(classifyPublicTourFailure(Object.create({ name: 'TypeError' }))).toBe('lookup-failed')
    for (const [code, reason] of [['57014', 'deadline-exceeded'], ['53300', 'database-failed']] as const) {
      expect(classifyPublicTourFailure(new TypeError('private wrapper', {
        cause: Object.assign(new Error('private cause'), { code }),
      }))).toBe(reason)
    }
  })

  it.each([
    ['53300', 'database-failed'],
    ['57014', 'deadline-exceeded'],
    ['08006', 'connection-failed'],
  ] as const)('logs known PostgreSQL code %s as %s without the error payload', async (code, reason) => {
    const secret = 'postgres-password=private; cookie=session-secret'
    const error = Object.assign(new Error(secret), { code, cause: new Error(secret) })
    mocks.resolve.mockRejectedValueOnce(error)
    const response = await GET(await signedRequest())

    expect(response.status).toBe(503)
    expect(loggedReason()).toBe(reason)
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain(secret)
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain(code)
  })

  it('logs client abort and deadline reasons while retaining 503 responses', async () => {
    const controller = new AbortController()
    controller.abort()
    const aborted = await GET(await signedRequest(controller.signal))
    expect(aborted.status).toBe(503)
    expect(loggedReason()).toBe('client-aborted')

    errorSpy.mockClear()
    mocks.resolve.mockRejectedValueOnce(new Error('Tour resolver deadline exceeded'))
    const deadline = await GET(await signedRequest())
    expect(deadline.status).toBe(503)
    expect(loggedReason()).toBe('deadline-exceeded')
  })

  it('proxy logs only a generated request ID and bounded connection reason', async () => {
    const secret = 'database-password=private; cookie=secret'
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw Object.assign(new TypeError(secret), { cause: new Error(secret) })
    }))
    const response = await proxy(new NextRequest('https://wingsgo.vn/tour/old', {
      headers: { host: 'wingsgo.vn' },
    }))

    expect(response.status).toBe(503)
    const log = errorSpy.mock.calls.find((call: unknown[]) => call[0] === 'Public tour route unavailable')
    expect(log).toBeDefined()
    expect(JSON.stringify(log)).not.toContain(secret)
    expect((log?.[1] as { reason?: string }).reason).toBe('connection-failed')
    expect((log?.[1] as { requestID?: string }).requestID).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu,
    )
  })
})
