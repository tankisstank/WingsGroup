import assert from 'node:assert/strict'

export const OFFICE_ADDRESS = 'Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội'
export const OLD_OFFICE_ADDRESS = `Tầng 12, Ngọc Khánh Plaza, ${OFFICE_ADDRESS}`
export const officeFields = ['travelOfficeAddress', 'wingsGroupV3.legalIdentity.travelOffice'] as const

type OfficeField = typeof officeFields[number]
type Document = Record<string, any>
export type OfficeChange = {
  id: number | string
  site: number | string
  code: string
  field: OfficeField
  before: string | null
  after: string
  reason: 'same-office' | 'cms-fallback'
}

export const readOfficeField = (document: Document, field: OfficeField): string | null => {
  const value = field === 'travelOfficeAddress'
    ? document.travelOfficeAddress
    : document.wingsGroupV3?.legalIdentity?.travelOffice
  assert(value == null || typeof value === 'string', `Invalid office field ${field}`)
  return value ?? null
}

export const planOfficeChanges = (settings: Document[], sites: Document[]): OfficeChange[] => {
  const changes: OfficeChange[] = []
  for (const document of settings) {
    const siteID = typeof document.site === 'object' ? document.site?.id : document.site
    const site = sites.find((candidate) => String(candidate.id) === String(siteID))
    assert(site, `Unknown site for settings ${document.id}`)
    assert(settings.filter((candidate) => String(typeof candidate.site === 'object'
      ? candidate.site?.id : candidate.site) === String(siteID)).length === 1,
    `Ambiguous site settings ${site.code}`)
    for (const field of officeFields) {
      const before = readOfficeField(document, field)
      const usesFallback = !before && ((site.code === 'wings-go' && field === 'travelOfficeAddress') ||
        (site.code === 'wings-group' && document.wingsGroupV3?.enabled === true &&
          field === 'wingsGroupV3.legalIdentity.travelOffice'))
      if (before !== OLD_OFFICE_ADDRESS && !usesFallback) continue
      changes.push({
        id: document.id,
        site: site.id,
        code: site.code,
        field,
        before,
        after: OFFICE_ADDRESS,
        reason: usesFallback ? 'cms-fallback' : 'same-office',
      })
    }
  }
  return changes
}

export const officePatch = (document: Document, change: OfficeChange, rollback = false): Document => {
  const value = rollback ? change.before : change.after
  if (change.field === 'travelOfficeAddress') return { travelOfficeAddress: value }
  assert.equal(change.field, 'wingsGroupV3.legalIdentity.travelOffice')
  return {
    wingsGroupV3: {
      ...document.wingsGroupV3,
      legalIdentity: { ...document.wingsGroupV3?.legalIdentity, travelOffice: value },
    },
  }
}

export const assertOfficePreimage = (document: Document, change: OfficeChange, rollback = false) => {
  const siteID = typeof document.site === 'object' ? document.site?.id : document.site
  assert.equal(String(document.id), String(change.id), 'Settings identity changed')
  assert.equal(String(siteID), String(change.site), 'Settings site changed')
  assert.equal(readOfficeField(document, change.field), rollback ? change.after : change.before,
    `Office conflict on ${change.code}/${change.field}`)
}

// Unknown text surfaces require a separate reviewed CMS patch, never a global replacement.
export const findOfficeMentions = (value: unknown, prefix = ''): Array<{ path: string; text: string }> => {
  if (typeof value === 'string') {
    return /(?:Phạm Huy Thông|Pham Huy Thong|Ngọc Khánh Plaza|Ngoc Khanh Plaza)/iu.test(value)
      ? [{ path: prefix, text: value }]
      : []
  }
  if (!value || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([key, entry]) => findOfficeMentions(entry, prefix ? `${prefix}.${key}` : key))
}
