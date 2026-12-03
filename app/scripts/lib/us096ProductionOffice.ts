import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  OFFICE_ADDRESS,
  readOfficeField,
  type OfficeChange,
} from './us096OfficeAddress'

export const TARGETS = {
  groupSite: 'wings-group',
  goSite: 'wings-go',
  pageID: '186',
  pagePath: '/lien-he',
  blockID: '6a91c80a0b29ad0032a6e912',
  columnID: 'c186',
  oldText: 'Tầng 12, Tòa nhà Ngọc Khánh Plaza, Số 1 Phạm Huy Thông, phường Giảng Võ, quận Ba Đình, TP. Hà Nội.',
  newText: 'Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội',
} as const

export type SettingsPreimage = {
  id: number | string
  site: number | string
  code: string
  field: OfficeChange['field']
  before: string | null
  updatedAt: string
}

export type PagePreimage = {
  id: number | string
  site: number | string
  pathname: string
  status: string
  locale: 'vi'
  updatedAt: string
  layout: Record<string, unknown>[]
}

export type ProductionOfficePlan = {
  version: 1
  databaseIdentity: string
  createdAt: string
  settings: SettingsPreimage[]
  page: PagePreimage
  afterLayout: Record<string, unknown>[]
  sha256: string
}

export const canonicalJson = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(',')}}`
  }
  return JSON.stringify(value)
}

export const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex')

export const identity = (document: Record<string, any>): string | number =>
  typeof document.site === 'object' && document.site ? document.site.id : document.site

export function buildSettingsPreimages(settings: Record<string, any>[], sites: Record<string, any>[]): SettingsPreimage[] {
  const targets = new Map(sites.map((site) => [String(site.id), site.code]))
  const selected = settings.flatMap<{ document: Record<string, any>; code: string; field: OfficeChange['field'] }>((document) => {
    const siteCode = targets.get(String(identity(document)))
    if (siteCode === TARGETS.groupSite) return [{ document, code: siteCode, field: 'wingsGroupV3.legalIdentity.travelOffice' as const }]
    if (siteCode === TARGETS.goSite) return [{ document, code: siteCode, field: 'travelOfficeAddress' as const }]
    return []
  })
  assert.equal(selected.length, 2, 'Expected exactly the WingsGroup and WingsGo settings records')
  const group = selected.find(({ code }) => code === TARGETS.groupSite)!
  const go = selected.find(({ code }) => code === TARGETS.goSite)!
  assert.equal(readOfficeField(group.document, group.field), 'Tầng 12, Ngọc Khánh Plaza, Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội', 'Unexpected WingsGroup office preimage')
  assert.equal(readOfficeField(go.document, go.field), null, 'Unexpected WingsGo fallback preimage')
  return [group, go].map(({ document, code, field }) => ({
    id: document.id,
    site: identity(document),
    code,
    field,
    before: readOfficeField(document, field),
    updatedAt: String(document.updatedAt),
  }))
}

function replaceExactText(value: unknown, expected: string, replacement: string): { value: unknown; count: number } {
  if (Array.isArray(value)) {
    let count = 0
    const next = value.map((item) => {
      const result = replaceExactText(item, expected, replacement)
      count += result.count
      return result.value
    })
    return { value: next, count }
  }
  if (!value || typeof value !== 'object') return { value, count: 0 }
  const node = value as Record<string, unknown>
  if (node.type === 'text' && (node.text === expected || node.text === replacement)) {
    return { value: node.text === expected ? { ...node, text: replacement } : node, count: 1 }
  }
  let count = 0
  const next = Object.fromEntries(Object.entries(node).map(([key, item]) => {
    const result = replaceExactText(item, expected, replacement)
    count += result.count
    return [key, result.value]
  }))
  return { value: next, count }
}

export function patchContactLeaf(layout: Record<string, any>[]): Record<string, any>[] {
  let targetColumns = 0
  let changedLeaves = 0
  const next = layout.map((block) => {
    if (String(block.id) !== TARGETS.blockID || block.blockType !== 'content') return block
    const columns = Array.isArray(block.columns) ? block.columns : []
    return { ...block, columns: columns.map((column: Record<string, any>) => {
      if (String(column.id) !== TARGETS.columnID) return column
      targetColumns += 1
      const result = replaceExactText(column.richText, TARGETS.oldText, TARGETS.newText)
      changedLeaves += result.count
      return { ...column, richText: result.value }
    }) }
  })
  assert.equal(targetColumns, 1, 'Expected exactly one target contact column')
  assert.equal(changedLeaves, 1, 'Expected exactly one exact current rich-text leaf')
  return next
}

export function validatePlan(plan: ProductionOfficePlan): void {
  assert.equal(plan.version, 1, 'Unsupported plan version')
  assert.match(plan.databaseIdentity, /^[a-zA-Z0-9._:-]+\/[a-zA-Z0-9_-]+$/, 'Invalid database identity')
  assert.equal(plan.settings.length, 2, 'Plan must own exactly two settings fields')
  assert.deepEqual(plan.settings.map((entry) => entry.code).sort(), ['wings-go', 'wings-group'])
  const group = plan.settings.find((entry) => entry.code === TARGETS.groupSite)!
  const go = plan.settings.find((entry) => entry.code === TARGETS.goSite)!
  assert.equal(group.field, 'wingsGroupV3.legalIdentity.travelOffice', 'Group field mapping mismatch')
  assert.equal(go.field, 'travelOfficeAddress', 'Go field mapping mismatch')
  assert.equal(group.before, 'Tầng 12, Ngọc Khánh Plaza, Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội')
  assert.equal(go.before, null)
  assert.notEqual(String(group.id), String(go.id), 'Duplicate settings identity')
  assert.notEqual(String(group.site), String(go.site), 'Duplicate site identity')
  assert.equal(String(plan.page.site), String(group.site), 'Contact page must belong to Group')
  assert.equal(String(plan.page.id), TARGETS.pageID)
  assert.equal(plan.page.pathname, TARGETS.pagePath)
  assert.equal(plan.page.locale, 'vi')
  assert.equal(plan.page.status, 'published')
  assert.deepEqual(patchContactLeaf(plan.page.layout), plan.afterLayout, 'Plan contains changes outside the owned text leaf')
  const { sha256: digest, ...body } = plan
  assert.equal(sha256(canonicalJson(body)), digest, 'Plan SHA256 mismatch')
}

export function resolvePageSiteCode(document: Record<string, any>, sites: Record<string, any>[]): string {
  const siteID = identity(document)
  const matches = sites.filter((site) => String(site.id) === String(siteID))
  assert.equal(matches.length, 1, 'Page site is missing or ambiguous')
  return matches[0].code
}

export function assertOfficeReadback(
  settings: Record<string, any>[],
  page: Record<string, any>,
  plan: ProductionOfficePlan,
  direction: 'apply' | 'rollback',
): void {
  for (const entry of plan.settings) {
    const matches = settings.filter((item) => String(item.id) === String(entry.id))
    assert.equal(matches.length, 1, 'Readback settings missing or ambiguous')
    assert.equal(String(identity(matches[0])), String(entry.site), 'Readback settings site mismatch')
    assert.equal(readOfficeField(matches[0], entry.field), direction === 'apply' ? OFFICE_ADDRESS : entry.before,
      'Readback office mismatch')
  }
  assert.equal(String(page.id), String(plan.page.id), 'Readback page identity mismatch')
  assert.equal(String(identity(page)), String(plan.page.site), 'Readback page site mismatch')
  assert.equal(page.pathname, plan.page.pathname, 'Readback page path mismatch')
  assert.equal(page._status, 'published', 'Readback page publication mismatch')
  assert.equal(canonicalJson(page.layout), canonicalJson(direction === 'apply' ? plan.afterLayout : plan.page.layout),
    'Readback contact content mismatch')
}
