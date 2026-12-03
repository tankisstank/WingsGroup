import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'

const root = 'E:/repo/WingsTravel/docs/verification/us-096-current-20261117'
const require = createRequire(resolve('package.json'))
require('dotenv').config({ path: resolve('.env'), quiet: true })
const base = (process.env.PLANE_BASE_URL || 'https://api.plane.so').replace(/\/$/u, '')
const workspace = process.env.PLANE_WORKSPACE_SLUG
const key = process.env.PLANE_API_KEY
assert(workspace && key, 'Missing existing Plane configuration')

async function request(pathname) {
  const response = await fetch(`${base}${pathname}`, {
    headers: { 'X-API-Key': key },
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  })
  assert(response.ok, `Plane read failed: ${response.status}`)
  return response.json()
}

async function list(pathname) {
  const records = []
  let next = pathname
  const visited = new Set()
  while (next) {
    assert(!visited.has(next), 'Pagination loop')
    visited.add(next)
    const body = await request(next)
    records.push(...(Array.isArray(body) ? body : body.results || []))
    if (body.next) {
      const url = new URL(body.next, base)
      assert.equal(url.origin, new URL(base).origin)
      next = url.pathname + url.search
    } else if (body.next_page_results && body.next_cursor) {
      const url = new URL(pathname, base)
      url.searchParams.set('cursor', body.next_cursor)
      next = url.pathname + url.search
    } else {
      next = null
    }
  }
  return records
}

const identifier = value => typeof value === 'object' && value ? value.id : value
const prefix = `/api/v1/workspaces/${workspace}`
const projects = await list(`${prefix}/projects/`)
const project = projects.find(item => item.identifier === 'WGO')
assert(project, 'WingsGo missing')
const projectPath = `${prefix}/projects/${project.id}`
const items = await list(`${projectPath}/work-items/?per_page=100`)
const parents = items.filter(item => item.external_id === 'story:US-096')
assert.equal(parents.length, 1)
const story = await request(`${projectPath}/work-items/${parents[0].id}/`)
const children = items.filter(item => identifier(item.parent) === story.id)
assert.equal(children.length, 7)
const epic = await request(`${projectPath}/work-items/${identifier(story.parent)}/`)
assert.equal(epic.external_id, 'epic-workitem:E07')
const states = await list(`${projectPath}/states/`)
const stateName = states.find(item => item.id === identifier(story.state))?.name
assert.equal(stateName, 'Đang thực hiện')
const selected = [story, ...children].map(item => {
  assert(item.start_date && item.target_date, 'Missing dates')
  assert(!/Tiêu chí chấp nhận \d+$/u.test(item.name), 'Generic child name')
  return Object.fromEntries(['id', 'name', 'parent', 'state', 'start_date', 'target_date', 'assignees', 'labels']
    .map(field => [field, Array.isArray(item[field]) ? item[field].map(identifier).sort() : identifier(item[field])]))
}).sort((left, right) => left.id.localeCompare(right.id))
const result = {
  at: new Date().toISOString(), project: project.name, epic: epic.name,
  state: stateName, missingCount: 0, missingDates: 0, genericChildren: 0,
  childCount: children.length, items: selected,
  descriptionSha256: createHash('sha256').update(story.description_html || '').digest('hex'),
  evidenceLinked: (story.description_html || '').includes('us-096-current-20261117/REPORT.md'),
}
if (!process.argv.includes('--before')) {
  const before = JSON.parse(readFileSync(`${root}/plane-contract-before.json`, 'utf8').replace(/^\uFEFF/u, ''))
  assert.deepEqual(result.items, before.items, 'Tracking fields changed outside evidence scope')
  assert(result.evidenceLinked, 'New measurement evidence absent from Plane')
}
console.log(JSON.stringify(result, null, 2))

