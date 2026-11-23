import { describe, expect, it } from 'vitest'

import {
  getPublicTourLegacyRoute,
  publicTourLegacyRoutes,
} from '@/tours/publicTourLegacyRoutes'

describe('audited public tour legacy routes', () => {
  it('contains the finite SQL backed inventory', () => {
    expect(publicTourLegacyRoutes).toHaveLength(22)
    expect(new Set(publicTourLegacyRoutes.map((route) => route.from)).size).toBe(22)
    expect(publicTourLegacyRoutes.every((route) => route.target.startsWith('/tour/'))).toBe(true)
  })

  it('binds an old path to the audited product and wrapper identity', () => {
    expect(getPublicTourLegacyRoute('/tour/hn-seoul-nami-everland-haitao')).toMatchObject({
      from: '/tour/hn-seoul-nami-everland-haitao',
      productID: 112,
      sourceWrapperID: 316,
      target: '/tour/ha-noi-seoul-nami-everland-hai-tao-vj',
      targetWrapperID: 316,
    })
  })

  it('does not infer an unreviewed case alias or arbitrary target', () => {
    expect(getPublicTourLegacyRoute('/tour/HN-SEOUL-NAMI-EVERLAND-haitao')).toBeNull()
    expect(getPublicTourLegacyRoute('/tour/unknown')).toBeNull()
  })
})
