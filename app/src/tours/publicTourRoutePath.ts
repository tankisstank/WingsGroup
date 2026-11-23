import { getLocaleFromPathname, getSiteAliasFromPathname } from '@/utilities/sitePaths'
import { getPublicTourLegacyRoute } from './publicTourLegacyRoutes'

export type PublicTourRouteDecision =
  | { action: 'none' }
  | { action: 'notFound' }
  | { action: 'redirect'; target: string }
  | { action: 'temporaryRedirect'; target: string; locale?: 'vi' }

export const isSafeLocalPagePath = (path: unknown): path is string =>
  typeof path === 'string' && path.length <= 512 && /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/u.test(path)

/** Authoring writes canonical ASCII slugs; never normalize a CMS destination. */
export const isCanonicalTourPath = (path: unknown): path is string =>
  typeof path === 'string' &&
  path.length <= 512 &&
  /^\/tour\/[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(path)

export const isValidPublicTourHost = (host: string): boolean => {
  if (!/^(?:\[[0-9a-f:]+\]|[a-z0-9.-]+)(?::[0-9]{1,5})?$/iu.test(host)) return false
  try {
    return Boolean(new URL(`http://${host}`).hostname)
  } catch {
    return false
  }
}

export const publicPagePathIdentity = (pathname: string) => {
  const alias = getSiteAliasFromPathname(pathname)
  const locale = getLocaleFromPathname(pathname)
  const offset = (alias ? 1 : 0) + (locale ? 1 : 0)
  const segments = pathname.split('/')
  const path = `/${segments.slice(offset + 1).join('/')}`
  if (!isSafeLocalPagePath(path) && !getPublicTourLegacyRoute(path)) return null
  const prefix = [alias, locale].filter(Boolean).map((segment) => `/${segment}`).join('')
  return { alias, locale, path, prefix }
}

export const publicTourPathIdentity = (pathname: string) => {
  const identity = publicPagePathIdentity(pathname)
  return identity && (isCanonicalTourPath(identity.path) || getPublicTourLegacyRoute(identity.path)) ? identity : null
}

/** Recognize the protected raw route shape without normalizing its slug. */
export const isRawSingleSlugTourPath = (pathname: string): boolean => {
  const alias = getSiteAliasFromPathname(pathname)
  const locale = getLocaleFromPathname(pathname)
  const offset = (alias ? 1 : 0) + (locale ? 1 : 0)
  const segments = pathname.split('/').slice(offset + 1)
  return segments.length === 2 && segments[0] === 'tour' && segments[1].length > 0
}

/** Next decodes route params once and the catch-all decodes again. Reject encoded
 * spellings rather than allowing either decoder to enter the protected route. */
export const hasEncodedTourPath = (pathname: string): boolean => {
  if (!pathname.includes('%')) return false
  let decoded = pathname
  for (let pass = 0; pass < 2; pass += 1) {
    try {
      decoded = decodeURIComponent(decoded)
    } catch {
      return true
    }
    if (publicTourPathIdentity(decoded)) return true
    // Encoded separators/dots must never become route structure.
    if (/[\\\u0000-\u001f]/u.test(decoded) || /(?:^|\/)\.{1,2}(?:\/|$)/u.test(decoded)) return true
  }
  return decoded.split('/').includes('tour')
}

export const parsePublicTourDecision = (body: unknown): PublicTourRouteDecision => {
  if (!body || typeof body !== 'object') throw new Error('Invalid tour decision')
  const value = body as Record<string, unknown>
  if (value.action === 'temporaryRedirect' && value.locale === 'vi' && Object.keys(value).length === 3 && isSafeLocalPagePath(value.target)) {
    return { action: 'temporaryRedirect', target: value.target, locale: 'vi' }
  }
  if (value.action === 'temporaryRedirect' && Object.keys(value).length === 2 && isSafeLocalPagePath(value.target)) {
    return { action: 'temporaryRedirect', target: value.target }
  }
  if (
    (value.action === 'none' || value.action === 'notFound') &&
    Object.keys(value).length === 1
  ) {
    return { action: value.action }
  }
  if (
    value.action === 'redirect' &&
    Object.keys(value).length === 2 &&
    isCanonicalTourPath(value.target)
  ) {
    return { action: 'redirect', target: value.target }
  }
  throw new Error('Invalid tour decision')
}
