import { getTrustedCMSOrigins } from '@/utilities/previewHandoff'

const normalizeOrigin = (value: string | null) => {
  if (!value) return null
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

export const sameOriginCookieMutation = (request: Request) => {
  if (!request.headers.get('cookie')) return true
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false
  const expectedOrigins = new Set([
    normalizeOrigin(request.url),
    ...getTrustedCMSOrigins(),
  ].filter((origin): origin is string => origin !== null))
  // Next's local proxy can rewrite the request URL to its internal listener.
  if (process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_SERVER_URL) {
    const origin = normalizeOrigin(process.env.NEXT_PUBLIC_SERVER_URL)
    if (origin && ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname)) {
      expectedOrigins.add(origin)
    }
  }
  const originHeader = request.headers.get('origin')
  if (originHeader !== null) {
    const origin = normalizeOrigin(originHeader)
    return origin !== null && expectedOrigins.has(origin)
  }
  const referer = request.headers.get('referer')
  if (!referer) return false
  const refererOrigin = normalizeOrigin(referer)
  return refererOrigin !== null && expectedOrigins.has(refererOrigin)
}
