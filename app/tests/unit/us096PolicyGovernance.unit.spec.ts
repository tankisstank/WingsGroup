import { describe, expect, it } from 'vitest'

import { validateWingsGroupV3Governance } from '@/collections/Pages/hooks/validateWingsGroupV3Governance'
import {
  WINGSGROUP_CONSENT_VERSION,
  WINGSGROUP_DATA_CONTACT,
  WINGSGROUP_LEAD_RETENTION_MONTHS,
  WINGSGROUP_POLICY_ROUTES,
  WINGSGROUP_PRIVACY_VERSION,
} from '@/lead-capture/wingsGroupV3'
import {
  WINGSGROUP_CONTENT_VALIDATION_MARKER,
  WINGSGROUP_LEGAL_IDENTITY,
  WINGSGROUP_POLICY_VALIDATION_MARKER,
} from '@/wingsgroup/corporateRoutes'

const privacy = {
  approvalReference: 'local-privacy-review',
  approvalState: 'approved',
  consentEvidenceReference: 'local-consent-evidence',
  consentRequired: true,
  consentVersion: WINGSGROUP_CONSENT_VERSION,
  dataSubjectContact: WINGSGROUP_DATA_CONTACT,
  dataSubjectRightsEvidence: 'local-rights-evidence',
  dataSubjectRightsStatement: 'Reviewed rights statement.',
  interBranchTransferAllowed: true,
  policyRouteEn: WINGSGROUP_POLICY_ROUTES.en,
  policyRouteVi: WINGSGROUP_POLICY_ROUTES.vi,
  policyVersion: WINGSGROUP_PRIVACY_VERSION,
  retentionMonths: WINGSGROUP_LEAD_RETENTION_MONTHS,
}

const policy = {
  approvalReference: 'local-policy-review',
  approvalState: 'approved',
  consentEvidenceReference: privacy.consentEvidenceReference,
  consentVersion: privacy.consentVersion,
  dataSubjectContact: privacy.dataSubjectContact,
  dataSubjectRightsEvidence: privacy.dataSubjectRightsEvidence,
  dataSubjectRightsStatement: privacy.dataSubjectRightsStatement,
  effectiveDate: '2026-09-01',
  legalEntity: WINGSGROUP_LEGAL_IDENTITY.legalEntityName,
  legalOwner: 'Authorized legal owner',
  policyVersion: privacy.policyVersion,
  privacyApprovalReference: privacy.approvalReference,
  retentionMonths: privacy.retentionMonths,
  scope: 'Reviewed policy scope',
  validationMarker: WINGSGROUP_POLICY_VALIDATION_MARKER,
  version: '1.0',
}

const page = {
  _status: 'published',
  hero: { type: 'none' },
  layout: [],
  pathname: '/chinh-sach-bao-mat',
  site: 1,
  title: 'Chính sách bảo mật',
  wingsGroupRoute: {
    archetype: 'policy',
    contentApproval: { en: null, vi: WINGSGROUP_CONTENT_VALIDATION_MARKER },
    managedBy: 'wingsgroup-v3',
    policy,
    publication: { en: 'hidden', vi: 'approved' },
  },
}

const request = (role: string, locale = 'vi') => ({
  locale,
  payload: {
    find: async () => ({
      docs: [{
        id: 20,
        site: 1,
        wingsGroupV3: {
          enabled: true,
          englishPublicationState: 'hidden',
          legalIdentity: WINGSGROUP_LEGAL_IDENTITY,
          privacy,
        },
      }],
    }),
    findByID: async () => ({ code: 'wings-group', id: 1 }),
  },
  user: { role },
})

describe('US096 retained policy governance', () => {
  for (const role of ['editor', 'site-manager']) {
    it.each([
      { title: 'Changed policy' },
      { layout: null },
      { hero: null },
      { relatedPages: null },
    ])(`requires super-admin review for ${role} public policy changes: %j`, async (data) => {
      await expect(validateWingsGroupV3Governance({
        data,
        originalDoc: page,
        req: request(role),
      } as never)).rejects.toThrow(/draft.*super-admin/)
    })

    it(`keeps ${role} policy draft saving and ordinary content publication`, async () => {
      const draft = await validateWingsGroupV3Governance({
        data: { _status: 'draft', title: 'Policy draft' },
        originalDoc: page,
        req: request(role),
      } as never)
      expect(draft.wingsGroupRoute.contentApproval.vi).toBeNull()

      const corporate = {
        ...page,
        pathname: '/ve-wingsgroup',
        wingsGroupRoute: { ...page.wingsGroupRoute, archetype: 'corporate', policy: undefined },
      }
      const published = await validateWingsGroupV3Governance({
        data: { title: 'Reviewed introduction' },
        originalDoc: corporate,
        req: request(role),
      } as never)
      expect(published.wingsGroupRoute.contentApproval.vi).toBe(WINGSGROUP_CONTENT_VALIDATION_MARKER)
    })
  }

  it('allows super-admin policy review and unchanged site-manager publication', async () => {
    for (const [role, data] of [
      ['super-admin', { title: 'Reviewed policy update' }],
      ['site-manager', { _status: 'published' }],
    ] as const) {
      const result = await validateWingsGroupV3Governance({
        data: { ...data },
        originalDoc: page,
        req: request(role),
      } as never)
      expect(result.wingsGroupRoute.contentApproval.vi).toBe(WINGSGROUP_CONTENT_VALIDATION_MARKER)
    }
  })
})
