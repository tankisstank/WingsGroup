import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(directory, '../../..')
const require = createRequire(path.join(root, 'app/package.json'))
require('dotenv').config({ path: path.join(root, 'app/.env'), quiet: true })
const checkpoint = '2026-11-14'
const storyRoot = path.join(root, 'docs/stories/epics/E11-zalo-mini-app')
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/plane/manifest.json'), 'utf8'))
const storyIds = Array.from({ length: 10 }, (_, index) => 'US-' + String(index + 97).padStart(3, '0'))
const source = 'wingstravel-plane-import'
const escapeHTML = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const labelSpecs = {
  bug: '#EF4444',
  feature: '#3B82F6',
  content: '#22C55E',
  infra: '#F97316',
  uat: '#A855F7',
  blocked: '#000000',
}
const classification = {
  'US-097': 'infra',
  'US-098': 'infra',
  'US-101': 'infra',
  'US-104': 'infra',
  'US-105': 'content',
  'US-106': 'uat',
}

function loadStory(id) {
  const folders = fs.readdirSync(storyRoot).filter((name) => name.startsWith(id + '-'))
  assert.equal(folders.length, 1, id + ' source folder must be unique')
  const folder = path.join(storyRoot, folders[0])
  for (const filename of ['overview.md', 'design.md', 'execplan.md', 'validation.md']) {
    assert(fs.statSync(path.join(folder, filename)).size > 0)
  }
  const text = fs.readFileSync(path.join(folder, 'overview.md'), 'utf8')
  const section = text.split('## Acceptance Criteria')[1]?.split('## Acceptance Details')[0]
  assert(section, id + ' needs explicit AC section')
  const titles = section.split(/\r?\n/).filter((line) => line.startsWith('- ')).map((line) => line.slice(2))
  const details = [...text.matchAll(/### AC(\d+) — [^\n]+\n\n([^]*?)(?=\n### AC|\n## Design Notes)/g)]
    .map((match) => match[2].trim())
  assert.equal(details.length, titles.length, id + ' title/detail count')
  assert(titles.every((title) => (id + ' - ' + title).length < 80), id + ' title length')
  const mapping = manifest.storyMappings[id]
  assert.equal(mapping.epicKey, 'E11')
  assert.equal(mapping.projectKey, 'core')
  assert.equal(mapping.planeStateOverride, 'Kế hoạch')
  assert.equal(mapping.proofStatusOverride, 'Pending')
  assert.equal(mapping.startDate, checkpoint)
  assert.equal(mapping.targetDate, checkpoint)
  return { id, folder, titles, details }
}

function ownedItems(items) {
  return items.filter((item) =>
    item.external_source === source &&
    (item.external_id === 'epic-workitem:E11' ||
      storyIds.some((id) => item.external_id === 'story:' + id || item.external_id.startsWith('child:' + id + '-ac-'))),
  )
}

function itemStoryId(item) {
  return storyIds.find((id) => item.external_id === 'story:' + id || item.external_id.startsWith('child:' + id + '-ac-'))
}

const stories = storyIds.map(loadStory)
assert.equal(stories.reduce((count, story) => count + story.titles.length, 0), 60)
if (process.argv.includes('--local-test')) {
  const fixtures = [
    { id: '1', external_source: source, external_id: 'epic-workitem:E11' },
    { id: '2', external_source: source, external_id: 'story:US-097' },
    { id: '3', external_source: source, external_id: 'child:US-104-ac-7' },
    { id: '4', external_source: source, external_id: 'story:US-096' },
    { id: '5', external_source: 'other-source', external_id: 'story:US-097' },
  ]
  assert.deepEqual(ownedItems(fixtures).map((item) => item.id), ['1', '2', '3'])
  assert.equal(itemStoryId(fixtures[2]), 'US-104')
  console.log(JSON.stringify({ localChecks: 'PASS', stories: 10, acceptanceCriteria: 60, scopeFixture: 'PASS' }, null, 2))
  process.exit(0)
}

const base = (process.env.PLANE_BASE_URL || 'https://api.plane.so').replace(/\/$/, '')
const workspace = process.env.PLANE_WORKSPACE_SLUG
assert(process.env.PLANE_API_KEY && workspace, 'Plane configuration missing; values intentionally hidden')

async function request(method, route, body) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await fetch(base + route, {
      method,
      headers: {
        'X-API-Key': process.env.PLANE_API_KEY,
        'Content-Type': 'application/json',
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(60000),
    })
    if (response.status === 429 && attempt < 4) {
      const retryAfter = Number(response.headers.get('Retry-After') || '65')
      const seconds = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 65
      console.warn('Plane rate limit; retrying rejected request in ' + seconds + 's')
      await new Promise((resolve) => setTimeout(resolve, seconds * 1000))
      continue
    }
    if (!response.ok) {
      throw new Error(method + ' ' + route + ' HTTP ' + response.status)
    }
    if (response.status === 204) return null
    return response.json()
  }
}

async function list(route) {
  const items = []
  let cursor = null
  const cursors = new Set()
  do {
    const page = await request('GET', route + (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''))
    if (Array.isArray(page)) return page
    assert(Array.isArray(page.results), 'Unexpected pagination envelope')
    items.push(...page.results)
    cursor = page.next_page_results ? page.next_cursor : null
    if (cursor) {
      assert(!cursors.has(cursor), 'Repeated API cursor')
      cursors.add(cursor)
    }
  } while (cursor)
  return items
}

const workspaceRoute = '/api/v1/workspaces/' + workspace
const projects = await list(workspaceRoute + '/projects/')
const project = projects.find((item) => item.identifier === 'WGCORE')
assert(project, 'Core project missing')
const projectRoute = workspaceRoute + '/projects/' + project.id
const states = await list(projectRoute + '/states/')
const plannedState = states.find((state) => state.name === 'Kế hoạch')
assert(plannedState, 'Kế hoạch state missing')
const members = await list(workspaceRoute + '/members/')
const owner = members.find((member) => (member.member?.display_name || member.display_name) === 'c0508g')
assert(owner, 'Default tracking owner missing')
const ownerId = owner.member?.id || owner.id
let types = []
try {
  types = await list(projectRoute + '/work-item-types/')
} catch (error) {
  if (!error.message.endsWith('HTTP 402')) throw error
}
const epicType = types.find((type) => type.name === 'Epic')
let items = await list(projectRoute + '/work-items/')
let scoped = ownedItems(items)
let epic = scoped.find((item) => item.external_id === 'epic-workitem:E11')
const checkpointNote = '<p>Ngày start/target 14/11/2026 là checkpoint lập backlog, không phải deadline bàn giao; chưa triển khai. Owner là owner tracking. Dependencies kỹ thuật nằm trong docs; chưa gán reviewer/dependency.</p>'

if (process.argv.includes('--apply-metadata')) {
  if (!epic) {
    const config = manifest.epics.find((candidate) => candidate.key === 'E11')
    assert(storyIds.every((id) => scoped.some((item) => item.external_id === 'story:' + id)), 'Import all stories first')
    epic = await request('POST', projectRoute + '/work-items/', {
      name: config.name,
      description_html: '<h2>' + escapeHTML(config.name) + '</h2><p>' + escapeHTML(config.description) + '</p>' + checkpointNote + '<p>Epic logic dạng work item cha; API loại Epic trả 402 Payment required. Không thay đổi gói tài khoản.</p>',
      external_source: source,
      external_id: 'epic-workitem:E11',
      state: plannedState.id,
      start_date: checkpoint,
      target_date: checkpoint,
      ...(epicType ? { type: epicType.id } : {}),
    })
    scoped.push(epic)
  }
  for (const item of scoped.filter((candidate) => candidate.external_id.startsWith('story:'))) {
    if (item.parent !== epic.id) {
      await request('PATCH', projectRoute + '/work-items/' + item.id + '/', { parent: epic.id })
    }
  }
  const labels = await list(projectRoute + '/labels/')
  for (const [name, color] of Object.entries(labelSpecs)) {
    if (!labels.some((label) => label.name === name)) {
      labels.push(await request('POST', projectRoute + '/labels/', { name, color }))
    }
  }
  for (const item of scoped) {
    const storyId = itemStoryId(item)
    const label = labels.find((candidate) => candidate.name === (classification[storyId] || 'feature'))
    let description = item.description_html || ''
    let name = item.name
    if (item.external_id.startsWith('child:')) {
      const story = stories.find((candidate) => candidate.id === storyId)
      const index = Number(item.external_id.split('-ac-')[1]) - 1
      assert(story && story.titles[index], 'Unexpected child external ID')
      name = storyId + ' - ' + story.titles[index]
      description = '<h3>' + escapeHTML(name) + '</h3><p>' + escapeHTML(story.details[index]) + '</p>' + checkpointNote
    } else if (!description.includes('checkpoint lập backlog')) {
      description += checkpointNote
    }
    await request('PATCH', projectRoute + '/work-items/' + item.id + '/', {
      name,
      description_html: description,
      assignees: [ownerId],
      labels: [label.id],
    })
  }
  // The standard importer creates a legacy Epic module; remove only this run's new duplicate.
  const modules = await list(projectRoute + '/modules/')
  const duplicate = modules.find((module) => module.external_id === 'epic-module:E11')
  if (duplicate) {
    assert.equal(duplicate.external_source, source)
    assert(duplicate.created_at >= '2026-11-14T00:00:00', 'Refuse deleting an older module')
    assert(epic.id, 'Epic parent must exist before removing its duplicate module')
    console.log(JSON.stringify({ removingOwnedDuplicateModule: duplicate.id, name: duplicate.name }))
    await request('DELETE', projectRoute + '/modules/' + duplicate.id + '/')
  }
  items = await list(projectRoute + '/work-items/')
  scoped = ownedItems(items)
  epic = scoped.find((item) => item.external_id === 'epic-workitem:E11')
}

const errors = []
assert(epic, 'E11 parent missing; run scoped metadata after import')
const check = (condition, message) => {
  if (!condition) errors.push(message)
}
check(scoped.length === 71, 'Expected Epic + 10 US + 60 AC')
if (epicType) check(epic.type === epicType.id, 'Epic type mismatch')
check(epic.name === manifest.epics.find((candidate) => candidate.key === 'E11').name, 'Epic name mismatch')
const labelRecords = await list(projectRoute + '/labels/')
const labelMap = new Map(labelRecords.map((label) => [label.id, label.name]))
for (const item of scoped) {
  const expectedLabel = classification[itemStoryId(item)] || 'feature'
  check(item.name.length < 80, item.external_id + ': long title')
  check(item.state === plannedState.id, item.external_id + ': incorrect state')
  check(item.start_date === checkpoint && item.target_date === checkpoint, item.external_id + ': dates mismatch')
  check(item.assignees?.length === 1 && item.assignees[0] === ownerId, item.external_id + ': owner mismatch')
  check(item.labels?.length === 1 && labelMap.get(item.labels[0]) === expectedLabel, item.external_id + ': label mismatch')
  check(!/Tiêu chí chấp nhận \d+$/.test(item.name), item.external_id + ': generic title')
  check(item.description_html?.includes('không phải deadline'), item.external_id + ': checkpoint note missing')
}
for (const story of stories) {
  const parents = scoped.filter((item) => item.external_id === 'story:' + story.id)
  check(parents.length === 1, story.id + ': duplicate/missing parent')
  const parent = parents[0]
  if (!parent) continue
  check(parent.parent === epic.id, story.id + ': wrong Epic')
  const children = scoped.filter((item) => item.external_id.startsWith('child:' + story.id + '-ac-'))
  check(children.length === story.titles.length, story.id + ': child count mismatch')
  for (let index = 0; index < story.titles.length; index += 1) {
    const child = children.find((item) => item.external_id === 'child:' + story.id + '-ac-' + (index + 1))
    check(child?.parent === parent.id, story.id + ': wrong/missing AC parent ' + (index + 1))
    check(child?.description_html?.includes(escapeHTML(story.details[index])), story.id + ': AC details missing ' + (index + 1))
  }
}
const modules = await list(projectRoute + '/modules/')
check(!modules.some((module) => module.external_id === 'epic-module:E11'), 'Duplicate Epic module remains')
const summary = {
  checkedAt: new Date().toISOString(),
  project: project.name,
  epic: { id: epic.id, name: epic.name, type: epicType ? 'Epic' : 'Parent work item (logical Epic)' },
  nativeEpicAvailable: Boolean(epicType),
  platformLimitation: epicType ? null : 'Epic type API returns 402 Payment required; no plan changes made',
  owner: 'c0508g',
  state: 'Kế hoạch',
  startDate: checkpoint,
  targetDate: checkpoint,
  dateMeaning: 'Planning checkpoint, not delivery deadline',
  storyCount: 10,
  childTaskCount: 60,
  inspectedItems: scoped.length,
  missingCount: errors.filter((error) => /missing|Expected/.test(error)).length,
  missingDates: scoped.filter((item) => !item.start_date || !item.target_date).length,
  genericChildNames: scoped.filter((item) => /Tiêu chí chấp nhận \d+$/.test(item.name)).length,
  errors,
}
console.log(JSON.stringify(summary, null, 2))
if (errors.length) process.exitCode = 1

