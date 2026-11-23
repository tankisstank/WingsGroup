import { describe, expect, it } from 'vitest'
import {
  getWingsGroupRoutePublicationState,
  WINGSGROUP_CONTENT_VALIDATION_MARKER,
  WINGSGROUP_LEGAL_IDENTITY,
} from '@/wingsgroup/corporateRoutes'

const page = {
  pathname: '/lien-he',
  wingsGroupRoute: {
    managedBy: 'wingsgroup-v3', archetype: 'contact',
    publication: { vi: 'approved' }, contentApproval: { vi: WINGSGROUP_CONTENT_VALIDATION_MARKER },
  },
}
const publication = (identity: Record<string, string>) => getWingsGroupRoutePublicationState({
  locale: 'vi', page, siteCode: 'wings-group',
  settings: { wingsGroupV3: { enabled: true, legalIdentity: identity } },
})

describe('US096 office CMS patch preserves public governance', () => {
  it.each([
    WINGSGROUP_LEGAL_IDENTITY.travelOffice,
    'Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội',
  ])('keeps an approved ordinary route public with approved office %s', (travelOffice) => {
    expect(publication({ ...WINGSGROUP_LEGAL_IDENTITY, travelOffice })).toBe('approved')
  })

  it('does not trust arbitrary office or changed legal/registered identity', () => {
    for (const patch of [
      { travelOffice: 'Another office' },
      { legalEntityName: 'Another legal entity' },
      { registeredOffice: 'Another registered office' },
    ]) {
      expect(publication({ ...WINGSGROUP_LEGAL_IDENTITY, ...patch })).toBe('hidden')
    }
  })
})
