import { describe, expect, it } from 'vitest'

import { getWingsGoPublicPath, getWingsGoSourcePath } from '@/utilities/wingsGoPageRoles'

describe('US-096 CMS/public page roles', () => {
  it('keeps catalog and old-home source records separate without copying content', () => {
    expect(getWingsGoSourcePath('wings-go', '/')).toBe('/tour')
    expect(getWingsGoSourcePath('wings-go', '/ve-wingsgo')).toBe('/')
    expect(getWingsGoPublicPath('wings-go', '/tour')).toBe('/')
    expect(getWingsGoPublicPath('wings-go', '/')).toBe('/ve-wingsgo')
  })

  it.each(['/gioi-thieu', '/tour/korea', '/lich-khoi-hanh', '/campaign']) (
    'preserves existing content route %s', (pathname) => {
      expect(getWingsGoSourcePath('wings-go', pathname)).toBe(pathname)
      expect(getWingsGoPublicPath('wings-go', pathname)).toBe(pathname)
    },
  )

  it.each(['wings-group', 'wing-side', 'wings-plus'])('isolates %s', (siteCode) => {
    for (const pathname of ['/', '/tour', '/ve-wingsgo']) {
      expect(getWingsGoSourcePath(siteCode, pathname)).toBe(pathname)
      expect(getWingsGoPublicPath(siteCode, pathname)).toBe(pathname)
    }
  })
})
