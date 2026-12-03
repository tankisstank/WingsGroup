import { describe, expect, it } from 'vitest'
import { validateWingsGroupV3Settings } from '@/fields/wingsGroupV3'
import { WINGSGROUP_LEGAL_IDENTITY } from '@/wingsgroup/corporateRoutes'
import {
  WINGSGROUP_CONSENT_VERSION,
  WINGSGROUP_DATA_CONTACT,
  WINGSGROUP_LEAD_RETENTION_MONTHS,
  WINGSGROUP_POLICY_ROUTES,
  WINGSGROUP_PRIVACY_VERSION,
} from '@/lead-capture/wingsGroupV3'
import {
  assertOfficePreimage,
  findOfficeMentions,
  OFFICE_ADDRESS,
  OLD_OFFICE_ADDRESS,
  officePatch,
  planOfficeChanges,
} from '../../scripts/lib/us096OfficeAddress'

const validateIdentity = (identity: Record<string, string>, role = 'super-admin') => {
  const data = { wingsGroupV3: {
    enabled: true,
    legalIdentity: identity,
    privacy: {
      policyVersion: WINGSGROUP_PRIVACY_VERSION,
      consentVersion: WINGSGROUP_CONSENT_VERSION,
      consentRequired: true,
      retentionMonths: WINGSGROUP_LEAD_RETENTION_MONTHS,
      dataSubjectContact: WINGSGROUP_DATA_CONTACT,
      interBranchTransferAllowed: true,
      policyRouteVi: WINGSGROUP_POLICY_ROUTES.vi,
      policyRouteEn: WINGSGROUP_POLICY_ROUTES.en,
    },
  } }
  return validateWingsGroupV3Settings({ data, req: { user: { role }, context: {} },
    originalDoc: {} } as never)
}

describe('US096 CMS office validation compatibility', () => {
  it.each([OFFICE_ADDRESS, OLD_OFFICE_ADDRESS])('accepts the approved office or rollback value: %s', (travelOffice) => {
    expect(() => validateIdentity({ ...WINGSGROUP_LEGAL_IDENTITY, travelOffice })).not.toThrow()
  })
  it('rejects other offices and changes to unrelated legal identity', () => {
    expect(() => validateIdentity({ ...WINGSGROUP_LEGAL_IDENTITY, travelOffice: 'Other office' })).toThrow('travelOffice')
    expect(() => validateIdentity({ ...WINGSGROUP_LEGAL_IDENTITY,
      travelOffice: OFFICE_ADDRESS, registrationNumber: 'Changed' })).toThrow('registrationNumber')
  })
  it('does not bypass release-governance permissions', () => {
    expect(() => validateIdentity({ ...WINGSGROUP_LEGAL_IDENTITY, travelOffice: OFFICE_ADDRESS }, 'editor'))
      .toThrow('super-admin')
  })
})

const sites = [{ id: 1, code: 'wings-go' }, { id: 2, code: 'wings-group' }, { id: 3, code: 'wing-side' }]

describe('US096 office CMS update plan', () => {
  it('updates the shared office and materializes WingsGo fallback without touching other offices', () => {
    const records = [
      { id: 10, site: 1, travelOfficeAddress: null, registeredOfficeAddress: 'Keep legal office' },
      { id: 20, site: 2, wingsGroupV3: { enabled: true, legalIdentity: {
        travelOffice: OLD_OFFICE_ADDRESS, registeredOffice: 'Keep registered office',
      } } },
      { id: 30, site: 3, travelOfficeAddress: 'Another office' },
    ]
    const changes = planOfficeChanges(records, sites)
    expect(changes).toHaveLength(2)
    expect(changes.map((change) => change.after)).toEqual([OFFICE_ADDRESS, OFFICE_ADDRESS])
    const patch = officePatch(records[1], changes[1])
    expect(patch.wingsGroupV3.legalIdentity.registeredOffice).toBe('Keep registered office')
    expect(officePatch(records[0], changes[0])).toEqual({ travelOfficeAddress: OFFICE_ADDRESS })
    expect(records[0].registeredOfficeAddress).toBe('Keep legal office')
    expect(records[2].travelOfficeAddress).toBe('Another office')
  })

  it('is a no-op for already correct values and unrelated addresses', () => {
    expect(planOfficeChanges([{ id: 10, site: 1, travelOfficeAddress: OFFICE_ADDRESS }], sites)).toEqual([])
    expect(planOfficeChanges([{ id: 30, site: 3, travelOfficeAddress: null }], sites)).toEqual([])
  })

  it('rejects tenant, preimage and duplicate settings conflicts', () => {
    const document = { id: 10, site: 1, travelOfficeAddress: OLD_OFFICE_ADDRESS }
    const [change] = planOfficeChanges([document], sites)
    expect(() => assertOfficePreimage({ ...document, site: 2 }, change)).toThrow('Settings site changed')
    expect(() => assertOfficePreimage({ ...document, travelOfficeAddress: 'Edited elsewhere' }, change)).toThrow('Office conflict')
    expect(() => planOfficeChanges([document, { ...document, id: 11 }], sites)).toThrow('Ambiguous')
  })

  it('rolls back only the owned field with conflict protection', () => {
    const document = { id: 10, site: 1, travelOfficeAddress: null }
    const [change] = planOfficeChanges([document], sites)
    const updated = { ...document, ...officePatch(document, change) }
    expect(() => assertOfficePreimage(updated, change, true)).not.toThrow()
    expect(officePatch(updated, change, true)).toEqual({ travelOfficeAddress: null })
    expect(() => assertOfficePreimage(document, change, true)).toThrow('Office conflict')
  })

  it('inventories localized rich-text exceptions without rewriting them', () => {
    const document = { layout: { vi: [{ children: [{ text: `Văn phòng: ${OLD_OFFICE_ADDRESS}` }] }] } }
    expect(findOfficeMentions(document)).toEqual([{
      path: 'layout.vi.0.children.0.text', text: `Văn phòng: ${OLD_OFFICE_ADDRESS}`,
    }])
    expect(document.layout.vi[0].children[0].text).toContain('Tầng 12')
  })
})
