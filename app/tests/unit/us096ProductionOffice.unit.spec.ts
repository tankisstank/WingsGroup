import '../../scripts/us096-production-office'
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  assertOfficeReadback,
  buildSettingsPreimages,
  resolvePageSiteCode,
  canonicalJson,
  patchContactLeaf,
  sha256,
  TARGETS,
  validatePlan,
} from '../../scripts/lib/us096ProductionOffice'

const makeFixture = () => {
  const sites = [{ id: 1, code: 'wings-group' }, { id: 2, code: 'wings-go' }, { id: 3, code: 'wing-side' }]
  const settings = [
    { id: 14, site: 1, updatedAt: 'g1', wingsGroupV3: { enabled: true, legalIdentity: { travelOffice: 'Tầng 12, Ngọc Khánh Plaza, Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội', registeredOffice: 'keep' } } },
    { id: 16, site: 2, updatedAt: 'g2', travelOfficeAddress: null, registeredOfficeAddress: 'keep' },
    { id: 17, site: 3, updatedAt: 'g3', travelOfficeAddress: 'other' },
  ]
  const leaf = { type: 'text', text: TARGETS.oldText, format: 0, version: 1 }
  const layout: Record<string, any>[] = [{ id: TARGETS.blockID, blockType: 'content', columns: [
    { id: TARGETS.columnID, richText: { root: { type: 'root', children: [leaf] } } },
    { id: 'other', richText: { root: { children: [{ type: 'text', text: TARGETS.oldText }] } } },
  ] }, { id: 'sibling', blockType: 'cta', text: 'preserve' }]
  return { sites, settings, layout }
}

describe('US096 PostgreSQL office patch plan', () => {
  it('plans only the two exact site settings fields and one scoped text leaf', () => {
    const { sites, settings, layout } = makeFixture()
    const preimages = buildSettingsPreimages(settings, sites)
    expect(preimages.map(({ id, code, field }) => [id, code, field])).toEqual([
      [14, 'wings-group', 'wingsGroupV3.legalIdentity.travelOffice'],
      [16, 'wings-go', 'travelOfficeAddress'],
    ])
    const after = patchContactLeaf(layout)
    expect(after[0].columns[0].richText.root.children[0].text).toBe(TARGETS.newText)
    expect(after[0].columns[1].richText.root.children[0].text).toBe(TARGETS.oldText)
    expect(after[1]).toEqual(layout[1])
    expect(settings[1].registeredOfficeAddress).toBe('keep')
  })

  it('rejects duplicate/missing target text and unexpected settings preimages', () => {
    const { sites, settings, layout } = makeFixture()
    expect(() => buildSettingsPreimages(settings.slice(1), sites)).toThrow('exactly')
    expect(() => patchContactLeaf([...layout, structuredClone(layout[0])])).toThrow('exactly one target')
    const changed = structuredClone(layout)
    changed[0].columns[0].richText.root.children[0].text = 'editor change'
    expect(() => patchContactLeaf(changed)).toThrow('exactly one exact')
  })

  it('binds the complete preimage plan to its digest and immutable target identity', () => {
    const { sites, settings, layout } = makeFixture()
    const body = {
      version: 1 as const,
      databaseIdentity: 'prod-db.example:5432/wingstravel',
      createdAt: '2026-11-13T00:00:00.000Z',
      settings: buildSettingsPreimages(settings, sites),
      page: { id: 186, site: 1, pathname: '/lien-he', status: 'published', locale: 'vi' as const, updatedAt: 'p1', layout },
      afterLayout: patchContactLeaf(layout),
    }
    const plan = { ...body, sha256: sha256(canonicalJson(body)) }
    validatePlan(plan)
    expect(() => validatePlan({ ...plan, databaseIdentity: 'wrong/db' })).toThrow('SHA256')
    expect(createHash('sha256').update(canonicalJson(body)).digest('hex')).toBe(plan.sha256)
    expect(resolvePageSiteCode({ site: 1 }, sites)).toBe('wings-group')
    expect(resolvePageSiteCode({ site: { id: 2 } }, sites)).toBe('wings-go')
    expect(() => resolvePageSiteCode({ site: 99 }, sites)).toThrow('missing or ambiguous')
    const rehash = (candidate: typeof plan) => {
      const { sha256: ignored, ...content } = candidate
      return { ...content, sha256: sha256(canonicalJson(content)) }
    }
    const wrongField = structuredClone(plan)
    wrongField.settings[0].field = 'travelOfficeAddress'
    expect(() => validatePlan(rehash(wrongField))).toThrow('Group field mapping')
    const wrongSite = structuredClone(plan)
    wrongSite.page.site = 2
    expect(() => validatePlan(rehash(wrongSite))).toThrow('must belong to Group')
    const published = { ...plan.page, _status: 'published' }
    assertOfficeReadback(settings, published, plan, 'rollback')
    expect(() => assertOfficeReadback(settings, published, plan, 'apply')).toThrow('office mismatch')
    const applied = structuredClone(settings)
    applied[0].wingsGroupV3!.legalIdentity.travelOffice = TARGETS.newText
    applied[1].travelOfficeAddress = TARGETS.newText as never
    assertOfficeReadback(applied, { ...published, layout: plan.afterLayout }, plan, 'apply')
    expect(() => assertOfficeReadback(applied, { ...published, site: 2, layout: plan.afterLayout }, plan, 'apply')).toThrow('page site')
  })

  it('guarantees advisory lock key and sequence precedes row locks and draft comparisons', async () => {
    const { authoringLockKey, lockAuthoringTransaction } = await import('../../src/tours/authoringLock')
    expect(authoringLockKey('1')).toBe('tour-authoring:site:1')
    expect(authoringLockKey('2')).toBe('tour-authoring:site:2')

    const executed: string[] = []
    const fakeSession = {
      db: {},
    }
    const fakeReq = {
      payload: {
        db: {
          packageName: '@payloadcms/db-postgres',
          execute: async ({ sql }: { sql: any }) => {
            executed.push(JSON.stringify(sql))
          },
          sessions: {
            'tx-test-1': fakeSession,
          },
        },
      },
      transactionID: 'tx-test-1',
    }

    await lockAuthoringTransaction(fakeReq as never, authoringLockKey('1'))
    expect(executed).toHaveLength(2)
    expect(executed[0]).toContain("set_config('lock_timeout'")
    expect(executed[1]).toContain('pg_advisory_xact_lock')
  })
})


