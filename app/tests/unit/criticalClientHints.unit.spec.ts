import { buildCustomRoute } from 'next/dist/server/lib/router-utils/filesystem'
import nextConfig from '../../next.config'
import {
  applicationSecurityHeaders,
  productionTransportSecurityHeader,
} from '../../src/utilities/securityHeaders'
import { describe, expect, it, vi } from 'vitest'

const criticalClientHint = 'Sec-CH-Prefers-Color-Scheme'
const privateNoCache = 'private, no-cache, no-store, max-age=0, must-revalidate'

describe('Next Critical-CH header scope', () => {
  it('keeps the hint on admin responses and preserves other headers', async () => {
    vi.stubEnv('NODE_ENV', 'production')

    try {
      const rules = await nextConfig.headers()
      const compiledRules = rules.map((rule) => ({
        headers: rule.headers,
        match: buildCustomRoute('header', rule).match,
      }))
      const matchedHeaders = (pathname: string) =>
        compiledRules.flatMap(({ headers, match }) => (match(pathname) ? headers : []))
      const values = (pathname: string, key: string) =>
        matchedHeaders(pathname)
          .filter((header) => header.key.toLowerCase() === key.toLowerCase())
          .map((header) => header.value)

      const adminPaths = ['/admin', '/admin/login/nested']
      const publicPaths = [
        '/',
        '/tours/vi/example',
        '/api/health',
        '/next/static/chunks/app.js',
        '/administrator',
      ]

      for (const pathname of adminPaths) {
        expect(values(pathname, 'Critical-CH')).toEqual([criticalClientHint])
      }

      for (const pathname of publicPaths) {
        expect(values(pathname, 'Critical-CH')).toEqual([])
      }

      for (const pathname of [...adminPaths, ...publicPaths]) {
        expect(values(pathname, 'Accept-CH')).toEqual([criticalClientHint])
        expect(values(pathname, 'Vary')).toEqual([criticalClientHint])

        for (const header of applicationSecurityHeaders) {
          expect(values(pathname, header.key)).toContain(header.value)
        }

        expect(values(pathname, productionTransportSecurityHeader.key)).toContain(
          productionTransportSecurityHeader.value,
        )
      }

      for (const pathname of [...adminPaths, '/api/health', '/next/static/chunks/app.js']) {
        expect(values(pathname, 'Cache-Control')).toEqual([privateNoCache])
      }

      for (const pathname of ['/', '/tours/vi/example', '/administrator']) {
        expect(values(pathname, 'Cache-Control')).toEqual([])
      }
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
