import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const require = createRequire(resolve('package.json'))
require('dotenv').config({ path: resolve('.env'), quiet: true })

const base = (process.env.PLANE_BASE_URL || 'https://api.plane.so').replace(/\/$/u, '')
const workspace = process.env.PLANE_WORKSPACE_SLUG
const apiKey = process.env.PLANE_API_KEY
assert(workspace && apiKey, 'Missing existing Plane configuration')
const apply = process.argv.includes('--apply')

async function request(pathname, method = 'GET', body) {
  const response = await fetch(`${base}${pathname}`, {
    method,
    headers: {
      'X-API-Key': apiKey,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  })
  assert(response.ok, `Plane ${method} failed: HTTP ${response.status}`)
  return response.status === 204 ? null : response.json()
}

async function list(pathname) {
  const items = []
  let nextPath = pathname
  const visited = new Set()
  while (nextPath) {
    assert(!visited.has(nextPath), 'Repeated pagination cursor')
    visited.add(nextPath)
    const body = await request(nextPath)
    items.push(...(Array.isArray(body) ? body : body.results || []))
    if (body.next) {
      const nextUrl = new URL(body.next, base)
      assert.equal(nextUrl.origin, new URL(base).origin, 'Unexpected pagination host')
      nextPath = `${nextUrl.pathname}${nextUrl.search}`
    } else if (body.next_page_results && body.next_cursor) {
      const nextUrl = new URL(pathname, base)
      nextUrl.searchParams.set('cursor', body.next_cursor)
      nextPath = `${nextUrl.pathname}${nextUrl.search}`
    } else {
      nextPath = null
    }
  }
  return items
}

function identifier(value) {
  return typeof value === 'object' && value ? value.id : value
}

const prefix = `/api/v1/workspaces/${workspace}`
const projects = await list(`${prefix}/projects/`)
const project = projects.find(item => item.identifier === 'WGO')
assert(project, 'WingsGo project missing')
const projectPath = `${prefix}/projects/${project.id}`
const items = await list(`${projectPath}/work-items/?per_page=100`)
const stories = items.filter(item => item.external_id === 'story:US-096')
assert.equal(stories.length, 1, 'Expected exactly one US-096')
let story = stories[0]
const children = items.filter(item => identifier(item.parent) === story.id)
assert.equal(children.length, 7, 'Expected seven child tasks')
const epic = await request(`${projectPath}/work-items/${identifier(story.parent)}/`)
assert.equal(epic.external_id, 'epic-workitem:E07', 'Incorrect Epic')

const states = await list(`${projectPath}/states/`)
const planned = states.find(item => item.name === 'Đang thực hiện')
assert(planned, 'Active implementation state missing')
const members = await list(`${projectPath}/members/`)
const owner = members.find(item =>
  [item.display_name, item.member?.display_name, item.username, item.member?.username]
    .includes('c0508g'),
)
assert(owner, 'Default owner c0508g missing')
const ownerId = owner.member?.id || owner.member_id || owner.id
const labels = await list(`${projectPath}/labels/`)
const labelIds = ['content', 'feature'].map(name => {
  const label = labels.find(item => item.name === name)
  assert(label, `Standard label ${name} missing`)
  return label.id
})

const verifiedItems = []
for (const item of [story, ...children]) {
  assert(item.name.length < 80, 'Title exceeds work item contract')
  assert(!/Tiêu chí chấp nhận \d+$/u.test(item.name), 'Generic child name')
  assert.equal(identifier(item.state), planned.id, 'Unexpected work item state')
  assert.equal(item.start_date, '2026-11-11', 'Unexpected start_date')
  assert.equal(item.target_date, '2026-11-11', 'Unexpected target_date')
  let current = item
  if (apply) {
    current = await request(`${projectPath}/work-items/${item.id}/`, 'PATCH', {
      assignees: [ownerId],
      labels: labelIds,
    })
  }
  const fresh = await request(`${projectPath}/work-items/${current.id}/`)
  assert.deepEqual((fresh.assignees || []).map(identifier), [ownerId], 'Owner mismatch')
  assert.deepEqual(
    (fresh.labels || []).map(identifier).sort(),
    [...labelIds].sort(),
    'Label mismatch',
  )
  assert.equal(identifier(fresh.state), planned.id)
  assert.equal(fresh.start_date, '2026-11-11')
  assert.equal(fresh.target_date, '2026-11-11')
  verifiedItems.push(fresh)
}
story = verifiedItems[0]
assert(story.description_html.includes('Số 1 Phạm Huy Thông'), 'Address missing in description')
assert(story.description_html.includes('không phải deadline'), 'Date limitation missing')
assert(story.description_html.includes('Giới thiệu'), 'About requirement missing')

console.log(JSON.stringify({
  checkedAt: new Date().toISOString(),
  project: project.name,
  projectId: project.id,
  story: story.name,
  storyId: story.id,
  sequenceId: story.sequence_id,
  epic: epic.name,
  correctEpic: true,
  status: planned.name,
  owner: 'c0508g',
  labels: ['content', 'feature'],
  start_date: story.start_date,
  target_date: story.target_date,
  datesMeaning: 'Requirements authoring checkpoint only; no release deadline agreed',
  childCount: children.length,
  childNames: children.map(item => item.name),
  missingDates: 0,
  genericChildren: 0,
  missingCount: 0,
}, null, 2))
