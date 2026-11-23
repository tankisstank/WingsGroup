import { webcrypto } from 'node:crypto'
import { NextRequest } from 'next/server'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { proxy, config } from '@/proxy'
import { createTrustedSiteContextHeaders, hasValidTrustedSiteContext } from '@/utilities/siteDomains'
import { mintPreviewHandoff, PREVIEW_HANDOFF_COOKIE } from '@/utilities/previewHandoff'
import { isCanonicalTourPath, isValidPublicTourHost, publicTourPathIdentity } from '@/tours/publicTourRoutePath'
import { publicTourLegacyRoutes } from '@/tours/publicTourLegacyRoutes'
import {
  authenticatePublicTourLookup,
  createPublicTourLookupHeaders,
  lookupPublicTourRoute,
  PUBLIC_TOUR_RESOLVER_PATH,
  publicTourResolverURL,
} from '@/tours/publicTourRouteTransport'

vi.mock('@/utilities/wingsGoLocalePolicy', () => ({
  getWingsGoVietnameseFallbackPath: (path: string) => path === '/about' ? '/gioi-thieu' : null,
}))

beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto)
  vi.stubEnv('SITE_CONTEXT_SECRET', 'public-tour-test-secret')
  vi.stubEnv('PREVIEW_HANDOFF_SECRET', 'public-tour-preview-secret')
  vi.stubEnv('PORT', '3199')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

const context = () => createTrustedSiteContextHeaders(new Headers(), {
  host: 'wingsgo.vn',
  publicPath: '/tour/old',
  requestID: 'tour-test',
})

describe('publicTourRouting path and transport boundaries', () => {
  it('uses a bounded five-second PostgreSQL pool acquisition ceiling', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/payload.config.ts'), 'utf8')
    expect(source).toContain('connectionTimeoutMillis: 5000')
    expect(source).not.toContain('connectionTimeoutMillis: 200')
  })
  it.each([
    '//evil.test/tour/new', 'https://evil.test/tour/new', '/tour/../new',
    '/tour/a/b', '/tour/%2fsecret', '/tour/%252fsecret', '/tour/a%5cb',
    '/tour/a\\b', '/tour/new?target=evil', '/tour/new#evil', '/tour/a\n',
    '/tour/.', '/tour/..', '/tour/a/', '/tour/a//', '/tour/a%00',
  ])('rejects unsafe targets: %s', (target) => {
    expect(isCanonicalTourPath(target)).toBe(false)
  })

  it('accepts only exact detail paths and retains the original prefix once', () => {
    expect(publicTourPathIdentity('/wing-side/it/tour/old')).toMatchObject({
      path: '/tour/old', prefix: '/wing-side/it', locale: 'it', alias: 'wing-side',
    })
    for (const path of ['/tour', '/tour/', '/tour/a/extra', '/tour/a/', '/tour//a', '/foo/tour/a']) {
      expect(publicTourPathIdentity(path)).toBeNull()
    }
    expect(config.matcher).not.toContain(PUBLIC_TOUR_RESOLVER_PATH)
  })

  it('uses a fixed configured listener and rejects injected port configuration', () => {
    expect(publicTourResolverURL()).toBe(`http://127.0.0.1:3199${PUBLIC_TOUR_RESOLVER_PATH}`)
    for (const port of ['0', '-1', '65536', '3000@evil.test', '3000/path', '03000']) {
      vi.stubEnv('PORT', port)
      expect(publicTourResolverURL).toThrow()
    }
  })

  it.each(['evil.test@wingsgo.vn', 'wingsgo.vn/path', 'wingsgo.vn,evil.test', 'https://wingsgo.vn', 'wingsgo.vn:99999'])('rejects malformed HTTP Host: %s', async (host) => {
    expect(isValidPublicTourHost(host)).toBe(false)
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const response = await proxy(new NextRequest('http://localhost/tour/old', { headers: { host } }))
    expect(response.status).toBe(404)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('authenticates a fresh lookup once without consuming the frontend context', async () => {
    const frontend = await context()
    frontend.set('authorization', 'Bearer private')
    frontend.set('x-forwarded-host', 'evil.test')
    const lookup = await createPublicTourLookupHeaders(frontend)
    expect(lookup.get('authorization')).toBeNull()
    expect(lookup.get('x-forwarded-host')).toBeNull()
    expect(lookup.get('x-site-context-nonce')).not.toBe(frontend.get('x-site-context-nonce'))
    const request = new Request(publicTourResolverURL(), { headers: lookup })
    expect(await authenticatePublicTourLookup(request)).toBe(true)
    expect(await authenticatePublicTourLookup(request)).toBe(false)
    expect(await hasValidTrustedSiteContext(frontend, { consumeReplayToken: true })).toBe(true)
  })

  it('rejects unsigned, altered preview, wrong method/path/query and forged context', async () => {
    expect(await authenticatePublicTourLookup(new Request(publicTourResolverURL()))).toBe(false)
    const signed = await createPublicTourLookupHeaders(await context())
    for (const url of [publicTourResolverURL() + '?path=/tour/other', 'http://127.0.0.1:3199/api/other']) {
      expect(await authenticatePublicTourLookup(new Request(url, { headers: signed }))).toBe(false)
    }
    expect(await authenticatePublicTourLookup(new Request(publicTourResolverURL(), { method: 'HEAD', headers: signed }))).toBe(false)
    const forged = new Headers(signed)
    forged.set('x-site-host', 'wingside.vn')
    expect(await authenticatePublicTourLookup(new Request(publicTourResolverURL(), { headers: forged }))).toBe(false)
    const token = await mintPreviewHandoff({ collection: 'tour-products', documentID: '46', locale: 'vi', path: '/tour/old', siteCode: 'wings-go' })
    const alteredCookie = new Headers(signed)
    alteredCookie.set('cookie', `${PREVIEW_HANDOFF_COOKIE}=${token}`)
    expect(await authenticatePublicTourLookup(new Request(publicTourResolverURL(), { headers: alteredCookie }))).toBe(false)
  })

  it('expires lookup contexts and binds the allowlisted preview cookie', async () => {
    const frontend = await context()
    frontend.set('cookie', `${PREVIEW_HANDOFF_COOKIE}=signed-preview; private-session=must-not-forward`)
    const signed = await createPublicTourLookupHeaders(frontend)
    expect(signed.get('cookie')).toBe(`${PREVIEW_HANDOFF_COOKIE}=signed-preview`)
    const expiredAt = Date.now() + 31000
    const clock = vi.spyOn(Date, 'now').mockReturnValue(expiredAt)
    expect(await authenticatePublicTourLookup(new Request(publicTourResolverURL(), { headers: signed }))).toBe(false)
    clock.mockRestore()
  })

  it('aborts a stalled loopback request within its fixed deadline', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_url: unknown, options: RequestInit) => new Promise((_resolve, reject) => {
      options.signal?.addEventListener('abort', () => reject(new Error('lookup aborted')), { once: true })
    })))
    await expect(lookupPublicTourRoute(await context())).rejects.toThrow('lookup aborted')
  })

  it.each([
    () => new Response('failure', { status: 500 }),
    () => new Response('{}', { headers: { 'content-type': 'text/html' } }),
    () => Response.json({ action: 'redirect', target: 'https://evil.test/tour/new' }),
    () => Response.json({ action: 'none', target: '/tour/new' }),
    () => new Response('x'.repeat(4097), { headers: { 'content-type': 'application/json' } }),
    () => new Response(null, { status: 301, headers: { location: '/evil' } }),
    () => { throw new Error('connection refused') },
  ])('fails closed on transport failure or an invalid decision', async (response) => {
    vi.stubGlobal('fetch', vi.fn(response))
    await expect(lookupPublicTourRoute(await context())).rejects.toThrow()
  })
})

describe('publicTourRouting Proxy HTTP responses', () => {
  it.each(['/tour/n--x', '/tour/UPPER', '/en/tour/n--x', '/wingsgo/vi/tour/UPPER'])('denies unrecognized raw tour slug %s without lookup', async (path) => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    for (const method of ['GET', 'HEAD']) {
      const response = await proxy(new NextRequest(`https://wingsgo.vn${path}`, { method, headers: { host: 'wingsgo.vn' } }))
      expect(response.status).toBe(404)
      if (method === 'HEAD') expect(await response.text()).toBe('')
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it.each(publicTourLegacyRoutes.filter((route) => [130, 132, 134, 135].includes(route.productID)))('routes exact audited multi-hyphen product $productID through Proxy', async (route) => {
    const fetchMock = vi.fn(async () => Response.json({ action: 'redirect', target: route.target }))
    vi.stubGlobal('fetch', fetchMock)
    for (const method of ['GET', 'HEAD']) {
      const response = await proxy(new NextRequest(`https://wingsgo.vn${route.from}`, { method, headers: { host: 'wingsgo.vn' } }))
      expect(response.status).toBe(301)
      expect(response.headers.get('location')).toBe(`https://wingsgo.vn${route.target}`)
      expect(await response.text()).toBe('')
    }
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(publicTourPathIdentity('/tour/unreviewed--slug')).toBeNull()
    expect(publicTourPathIdentity(route.from.replace('tour/', 'tour/%61'))).toBeNull()
    expect(isCanonicalTourPath(route.from)).toBe(false)
  })

  it('redirects the registered WingsGo local catalog to its home', async () => {
    const response = await proxy(new NextRequest('http://wingsgo.local/tour?market=asia'))
    expect(response.status).toBe(308)
    expect(response.headers.get('location')).toBe('http://wingsgo.local/?market=asia')
  })

  it.each([
    ['wingsgo.vn', '/en/about'],
    ['wingsgo.local', '/en/about'],
    ['localhost', '/wingsgo/en/about'],
  ])('returns one-hop VI fallback with query for %s%s', async (host, path) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ action: 'temporaryRedirect', target: '/gioi-thieu', locale: 'vi' })))
    const response = await proxy(new NextRequest(`http://${host}${path}?source=en`, { headers: { host } }))
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe(`http://${host}${path.startsWith('/wingsgo') ? '/wingsgo/vi' : ''}/gioi-thieu?source=en`)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  })
  it.each(['/tour/%6Fld', '/tour/%256Fld', '/%74our/old', '/%65n/tour/old', '/%77ingsgo/tour/old', '/tour/a%2fb', '/tour/%252e%252e'])('rejects encoded incoming NextRequest %s before lookup/render', async (path) => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    for (const method of ['GET', 'HEAD']) {
      const response = await proxy(new NextRequest(`http://localhost${path}`, { method }))
      expect(response.status).toBe(404)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      if (method === 'HEAD') expect(await response.text()).toBe('')
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('scopes encoded EN fallback denial to WingsGo only', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const foreign = await proxy(new NextRequest('https://wingsplus.vn/en/%61bout', { headers: { host: 'wingsplus.vn' } }))
    expect(foreign.status).toBe(200)
    expect(fetchMock).not.toHaveBeenCalled()
    const go = await proxy(new NextRequest('https://wingsgo.vn/en/%61bout', { headers: { host: 'wingsgo.vn' } }))
    expect(go.status).toBe(404)
  })
  it.each(['GET', 'HEAD'])('returns exact 301 before render for %s and preserves safe query/prefix', async (method) => {
    vi.stubEnv('NODE_ENV', 'production')
    const fetchMock = vi.fn(async (_url: unknown, _options?: RequestInit) => Response.json({ action: 'redirect', target: '/tour/new' }))
    vi.stubGlobal('fetch', fetchMock)
    const response = await proxy(new NextRequest('https://wingsgo.vn/en/tour/old?source=card&_rsc=internal', { method, headers: { host: 'wingsgo.vn' } }))
    expect(response.status).toBe(301)
    expect(response.headers.get('location')).toBe('https://wingsgo.vn/en/tour/new?source=card')
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.text()).toBe('')
    expect(fetchMock.mock.calls[0][0]).toBe(publicTourResolverURL())
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ cache: 'no-store', redirect: 'error', method: 'GET' })
  })

  it.each(['GET', 'HEAD'])('returns real 404/503 with HEAD parity for %s', async (method) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ action: 'notFound' })))
    const request = () => new NextRequest('https://wingside.vn/tour/draft-linked', { method, headers: { host: 'wingside.vn', cookie: 'fake=preview; __prerender_bypass=forged' } })
    const missing = await proxy(request())
    expect(missing.status).toBe(404)
    expect(missing.headers.get('cache-control')).toBe('private, no-store')
    expect(await missing.text()).toBe(method === 'HEAD' ? '' : 'Not Found')
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    const failed = await proxy(request())
    expect(failed.status).toBe(503)
    expect(failed.headers.get('cache-control')).toBe('private, no-store')
    expect(await failed.text()).toBe(method === 'HEAD' ? '' : 'Service Unavailable')
  })

  it('never derives the listener or signed tenant from malicious forwarded hosts/URLs', async () => {
    const fetchMock = vi.fn(async (_url: unknown, options: RequestInit) => {
      const headers = new Headers(options.headers)
      expect(headers.get('x-site-host')).toBe('unknown.invalid')
      expect(headers.get('x-site-code')).toBeNull()
      expect(headers.get('x-forwarded-host')).toBeNull()
      return Response.json({ action: 'notFound' })
    })
    vi.stubGlobal('fetch', fetchMock)
    const response = await proxy(new NextRequest('http://127.0.0.1:9999/tour/old', {
      headers: { host: 'unknown.invalid', 'x-forwarded-host': 'wingsgo.vn', 'x-site-code': 'wings-go', 'x-forwarded-proto': 'https://evil.test' },
    }))
    expect(response.status).toBe(404)
    expect(fetchMock.mock.calls[0][0]).toBe(publicTourResolverURL())
  })

  it('leaves generic pages, non-GET requests and APIs outside the lookup', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    for (const [path, method] of [['/about', 'GET'], ['/tour/old', 'POST'], ['/api/internal-public-tour-route', 'GET']]) {
      expect((await proxy(new NextRequest(`https://wingsgo.vn${path}`, { method, headers: { host: 'wingsgo.vn' } }))).status).toBe(200)
    }
    const tourRedirect = await proxy(new NextRequest('https://wingsgo.vn/tour', { method: 'GET', headers: { host: 'wingsgo.vn' } }))
    expect(tourRedirect.status).toBe(308)
    expect(tourRedirect.headers.get('location')).toBe('https://wingsgo.vn/')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
