import {
  createTrustedSiteContextHeaders,
  hasValidTrustedSiteContext,
} from '@/utilities/siteDomains'
import { PREVIEW_HANDOFF_COOKIE } from '@/utilities/previewHandoff'
import { parsePublicTourDecision } from './publicTourRoutePath'

export const PUBLIC_TOUR_RESOLVER_PATH = '/api/internal-public-tour-route'
export const PUBLIC_TOUR_NO_STORE = 'private, no-store'
const purposeHeader = 'x-public-tour-authorization'

export const previewCookie = (headers: Headers): string => {
  const cookies = (headers.get('cookie') || '').split(';').map((item) => item.trim())
  const matches = cookies.filter((item) => item.startsWith(`${PREVIEW_HANDOFF_COOKIE}=`))
  return matches.length === 1 && matches[0].length <= 4200 ? matches[0] : ''
}

const transportSignature = async (headers: Headers): Promise<string> => {
  const secret = process.env.SITE_CONTEXT_SECRET?.trim() || process.env.PAYLOAD_SECRET?.trim()
  if (!secret) throw new Error('Missing tour resolver secret')
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { hash: 'SHA-256', name: 'HMAC' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(JSON.stringify([
      'public-tour-route-v1',
      'GET',
      PUBLIC_TOUR_RESOLVER_PATH,
      headers.get('x-site-context-signature'),
      headers.get('cookie') || '',
    ])),
  )
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export const createPublicTourLookupHeaders = async (context: Headers): Promise<Headers> => {
  const fresh = await createTrustedSiteContextHeaders(new Headers(), {
    host: context.get('x-site-host') || '',
    locale: context.get('x-locale'),
    publicPath: context.get('x-public-path') || '',
    requestID: context.get('x-request-id') || '',
    siteCode: context.get('x-site-code'),
    sitePrefix: context.get('x-site-prefix'),
  })
  const cookie = previewCookie(context)
  if (cookie) fresh.set('cookie', cookie)
  fresh.set('accept', 'application/json')
  fresh.set(purposeHeader, await transportSignature(fresh))
  return fresh
}

export const authenticatePublicTourLookup = async (request: Request): Promise<boolean> => {
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.pathname !== PUBLIC_TOUR_RESOLVER_PATH || url.search) {
    return false
  }
  const received = request.headers.get(purposeHeader)
  if (!received || !/^[a-f0-9]{64}$/u.test(received)) return false
  const expected = await transportSignature(request.headers)
  let difference = 0
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ received.charCodeAt(index)
  }
  return difference === 0 && hasValidTrustedSiteContext(request.headers, { consumeReplayToken: true })
}

export const publicTourResolverURL = (): string => {
  // Next standalone's documented default listener is 3000; never use request headers.
  const port = process.env.PORT || '3000'
  if (!/^[1-9][0-9]{0,4}$/u.test(port) || Number(port) > 65535) {
    throw new Error('Invalid resolver listener port')
  }
  return `http://127.0.0.1:${port}${PUBLIC_TOUR_RESOLVER_PATH}`
}

export const lookupPublicTourRoute = async (context: Headers) => {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 1000)
  try {
    const response = await fetch(publicTourResolverURL(), {
      cache: 'no-store',
      headers: await createPublicTourLookupHeaders(context),
      method: 'GET',
      redirect: 'error',
      signal: controller.signal,
    })
    if (response.status !== 200 || !/^application\/json(?:;|$)/iu.test(response.headers.get('content-type') || '')) {
      throw new Error('Tour resolver unavailable')
    }
    const reader = response.body?.getReader()
    if (!reader) throw new Error('Empty tour resolver response')
    const chunks: Uint8Array[] = []
    let length = 0
    try {
      while (true) {
        const chunk = await reader.read()
        if (chunk.done) break
        length += chunk.value.byteLength
        if (length > 4096) throw new Error('Oversized tour resolver response')
        chunks.push(chunk.value)
      }
    } finally {
      await reader.cancel()
    }
    const bytes = new Uint8Array(length)
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.byteLength
    }
    return parsePublicTourDecision(JSON.parse(new TextDecoder().decode(bytes)))
  } finally {
    clearTimeout(timeout)
  }
}
