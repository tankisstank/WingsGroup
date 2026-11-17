import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
const require = createRequire(new URL('../app/package.json', import.meta.url))
require('dotenv').config({ path: 'E:/repo/WingsTravel/app/.env', quiet: true })
const base = (process.env.PLANE_BASE_URL || 'https://api.plane.so').replace(/\/$/, '')
const workspace = process.env.PLANE_WORKSPACE_SLUG
const headers = { 'X-API-Key': process.env.PLANE_API_KEY }
const get = async (path) => {
  const response = await fetch(base + path, { headers })
  assert.equal(response.status, 200, `Plane read ${path} returned ${response.status}`)
  return response.json()
}
const list = async (path) => {
  const entries = []
  let cursor
  do {
    const response = await get(path + (cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''))
    if (Array.isArray(response)) return response
    entries.push(...response.results)
    cursor = response.next_page_results ? response.next_cursor : null
  } while (cursor)
  return entries
}
const root = `/api/v1/workspaces/${workspace}`
const projects = await list(root + '/projects/')
const project = projects.find((item) => item.identifier === 'WGO')
assert.ok(project, 'WingsGo project missing')
const prefix = `${root}/projects/${project.id}`
const [states, items] = await Promise.all([list(prefix + '/states/'), list(prefix + '/work-items/')])
const stateNames = new Map(states.map((state) => [state.id, state.name]))
const previousPath = new URL('../docs/stories/epics/E07-tour-product-platform/US-094-wingsgo-homepage-working-day-departures/plane-verification.json', import.meta.url)
const previous = JSON.parse(readFileSync(previousPath, 'utf8'))
const ids = new Set(previous.items.map((item) => item.id))
const relevant = items.filter((item) => ids.has(item.id))
assert.equal(relevant.length, 11)
const story = relevant.find((item) => item.external_id === 'story:US-094')
const children = relevant.filter((item) => item.external_id?.startsWith('child:US-094-ac-'))
assert.equal(story.parent, previous.epic.id)
assert.equal(children.length, 10)
assert.ok(story.description_html?.includes('8054e258'), 'Plane story must carry final deployed source SHA')
assert.ok(story.description_html?.includes('docs/stories/epics/E07-tour-product-platform/US-094-wingsgo-homepage-working-day-departures/production-release-20261104.md'), 'Durable root evidence path missing')
assert.ok(!story.description_html?.includes('us094-implementation-20261104/candidate/docs/'), 'Obsolete candidate proof path remains')
const result = relevant.map((item) => ({
  id: item.id, external_id: item.external_id, name: item.name, state: stateNames.get(item.state),
  start_date: item.start_date, target_date: item.target_date, parent: item.parent,
  assignees: item.assignees,
}))
for (const item of result) {
  assert.equal(item.start_date, '2026-11-04', item.external_id)
  assert.equal(item.target_date, '2026-11-04', item.external_id)
  assert.ok(!/Tiêu chí chấp nhận \d+$/.test(item.name))
  assert.ok(item.name.length < 80)
  assert.equal(item.state, 'Đã bàn giao')
  assert.deepEqual(item.assignees, ['2792b34c-d5f0-481a-b561-48808098906b'], 'owner must remain c0508g')
  if (item.external_id.startsWith('child:')) assert.equal(item.parent, story.id)
}
const evidence = {
  verifiedAt: new Date().toISOString(), project: { id: project.id, name: project.name }, epic: previous.epic,
  story: 'US-094', state: 'Đã bàn giao', proof: 'Full; production deployed and verified',
  technicalReview: { verdict: 'GO production sequence', commit: '8054e258fb9dd622d262c342253457770ee5a864', findingsP1P2P3: 0, log: 'us094-implementation-20261104/production-final/release-review-final.log' },
  dateMeaning: 'Actual implementation/review/production delivery04Nov; original requirements02Nov retained',
  checks: { items: 11, children: 10, unchangedWorkItemIds: 11, missingCount: 0, missingDates: 0, genericChildNames: 0, incorrectParents: 0, incorrectStates: 0, incorrectOwners: 0 },
  items: result,
}
console.log(JSON.stringify(evidence, null, 2))
