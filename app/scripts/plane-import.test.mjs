import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'

const source = fs.readFileSync(new URL('./plane-import.mjs', import.meta.url), 'utf8')
const helpers = [
  source.slice(source.indexOf('function extractSection('), source.indexOf('function toProofStatusKey(')),
  source.slice(source.indexOf('function toDateOnly('), source.indexOf('function toProofStatusLabel(')),
].join('\n')
const context = vm.createContext({})
const { extractAcceptanceCriteria, deriveRecordDates, deriveChildDates } = vm.runInContext(
  `${helpers}\n({ extractAcceptanceCriteria, deriveRecordDates, deriveChildDates })`,
  context,
)

const story = {
  id: 'US-093',
  created_at: '2026-10-30 12:00:00',
  evidence: 'Deployed 2026-10-31; no automated E2E rerun.',
}
const mapping = { startDate: '2026-10-30', targetDate: '2026-10-31' }

test('keeps every US-093 criterion, including regression AC7', () => {
  const overview = fs.readFileSync(
    new URL('../../docs/stories/epics/E07-tour-product-platform/US-093-wingsgo-departure-schedule-v2/overview.md', import.meta.url),
    'utf8',
  )
  const criteria = extractAcceptanceCriteria(overview)
  assert.equal(criteria.length, 7)
  assert.match(criteria[6], /^AC7 — Không hồi quy/)
})

test('uses explicit delivery dates instead of inventing one day per criterion', () => {
  const dates = deriveRecordDates(story, 7, mapping)
  assert.equal(dates.startDate, '2026-10-30')
  assert.equal(dates.targetDate, '2026-10-31')
  for (let index = 0; index < 7; index += 1) {
    const child = deriveChildDates(story, index, 7, mapping)
    assert(child.startDate >= mapping.startDate)
    assert(child.targetDate <= mapping.targetDate)
  }
})

test('retains an explicit child evidence date', () => {
  const child = deriveChildDates(story, 5, 7, {
    ...mapping,
    childDateOverrides: { 6: { startDate: '2026-10-31', targetDate: '2026-10-31' } },
  })
  assert.equal(child.startDate, '2026-10-31')
  assert.equal(child.targetDate, '2026-10-31')
})

test('preserves legacy inferred dates when no explicit mapping exists', () => {
  const dates = deriveRecordDates(story, 6)
  assert.equal(dates.startDate, '2026-10-30')
  assert.equal(dates.targetDate, '2026-11-04')
})

test('rejects a mapped target before its start', () => {
  assert.throws(
    () => deriveRecordDates(story, 7, { startDate: '2026-10-31', targetDate: '2026-10-30' }),
    /Invalid mapped dates for US-093/,
  )
})
