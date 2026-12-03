import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const require = createRequire(path.join(root, 'app/package.json'))
require('dotenv').config({ path: path.join(root, 'app/.env'), quiet: true })
const storyRoot = path.join(root, 'docs/stories/epics/E11-zalo-mini-app')
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'docs/plane/manifest.json'), 'utf8'))
const source = 'wingstravel-plane-import'
const ids = Array.from({ length: 10 }, (_, index) => 'US-' + String(index + 97).padStart(3, '0'))
const escapeHTML = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const stories = ids.map((id) => {
  const folders = fs.readdirSync(storyRoot).filter((name) => name.startsWith(id + '-'))
  assert.equal(folders.length, 1)
  const overview = fs.readFileSync(path.join(storyRoot, folders[0], 'overview.md'), 'utf8')
  assert(overview.includes('## Phạm vi hiện hành — user duyệt 14/11/2026'))
  assert(overview.includes('zalo-phase1-catalog-2026-11-14/decision.md'))
  const titles = overview.split('## Acceptance Criteria')[1].split('## Acceptance Details')[0]
    .split(/\r?\n/).filter((line) => line.startsWith('- ')).map((line) => line.slice(2))
  const details = [...overview.matchAll(/### AC(\d+) — [^\n]+\r?\n\r?\n([^]*?)(?=\r?\n### AC|\r?\n## Design Notes)/g)]
    .map((match) => match[2].trim())
  assert(titles.length >= 5 && titles.length <= 7)
  assert.equal(details.length, titles.length)
  assert.equal(manifest.storyMappings[id].epicKey, 'E11')
  assert.equal(manifest.storyMappings[id].projectKey, 'core')
  assert(manifest.storyMappings[id].proofStatusNote.includes('zalo-phase1-catalog-2026-11-14/decision.md'))
  assert.equal(manifest.storyMappings[id].planeStateOverride, ['US-097', 'US-098'].includes(id) ? 'Đang thực hiện' : 'Kế hoạch')
  return { id, titles, details, overview }
})

function select(items, externalId) {
  const matches = items.filter((item) => item.external_source === source && item.external_id === externalId)
  assert.equal(matches.length, 1, 'Missing/duplicate item: ' + externalId)
  return matches[0]
}

if (process.argv.includes('--local-test')) {
  const fixture = { external_source: source, external_id: 'story:US-097' }
  assert.equal(select([fixture, { ...fixture, external_source: 'other' }], fixture.external_id), fixture)
  assert.throws(() => select([fixture, fixture], fixture.external_id))
  assert.throws(() => select([], fixture.external_id))
  assert.equal(escapeHTML('<&>'), '&lt;&amp;&gt;')
  assert.equal(stories.reduce((count, story) => count + story.titles.length, 0), 60)
  console.log('PASS: 10 story mappings, 60 AC details, exact source/ID isolation, duplicate/missing guards, HTML escaping')
  process.exit(0)
}

assert(process.env.PLANE_API_KEY && process.env.PLANE_WORKSPACE_SLUG, 'Missing Plane configuration')
const base = (process.env.PLANE_BASE_URL || 'https://api.plane.so').replace(/\/$/, '')
const route = '/api/v1/workspaces/' + process.env.PLANE_WORKSPACE_SLUG
  + '/projects/5af23c1f-7c6b-4b22-91c2-bcba6ea262e0'
async function request(method, endpoint, body) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await fetch(base + endpoint, {
      method,
      headers: { 'X-API-Key': process.env.PLANE_API_KEY, 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(60000),
    })
    if (response.status === 429 && attempt < 4) {
      const seconds = Number(response.headers.get('Retry-After'))
      await new Promise((resolve) => setTimeout(resolve, (seconds > 0 ? seconds : 65) * 1000))
      continue
    }
    assert(response.ok, method + ' HTTP ' + response.status)
    return response.json()
  }
}
async function list(endpoint) {
  const items = []
  const cursors = new Set()
  let cursor = null
  do {
    const page = await request('GET', endpoint + (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''))
    if (Array.isArray(page)) return page
    assert(Array.isArray(page.results))
    items.push(...page.results)
    cursor = page.next_page_results ? page.next_cursor : null
    if (cursor) {
      assert(!cursors.has(cursor), 'Repeated cursor')
      cursors.add(cursor)
    }
  } while (cursor)
  return items
}
const states = await list(route + '/states/')
const state = states.find((item) => item.name === 'Đang thực hiện')
assert(state)
let items = await list(route + '/work-items/')
const epic = select(items, 'epic-workitem:E11')
const phaseNote = (story) => '<p>' + escapeHTML(manifest.storyMappings[story.id].proofStatusNote) + '</p>'
const epicOverview = fs.readFileSync(path.join(storyRoot, 'overview.md'), 'utf8')
if (process.argv.includes('--restore-details')) {
  await request('PATCH', route + '/work-items/' + epic.id + '/', {
    description_html: '<pre>' + escapeHTML(epicOverview) + '</pre>',
  })
  // Stock sync retains short AC titles but drops the full acceptance detail.
  for (const story of stories) {
    const parent = select(items, 'story:' + story.id)
    assert.equal(parent.parent, epic.id)
    for (let index = 0; index < story.titles.length; index += 1) {
      const child = select(items, 'child:' + story.id + '-ac-' + (index + 1))
      assert.equal(child.parent, parent.id)
      await request('PATCH', route + '/work-items/' + child.id + '/', {
        description_html: '<h3>' + escapeHTML(story.titles[index]) + '</h3><p>'
          + escapeHTML(story.details[index]) + '</p>' + phaseNote(story),
      })
    }
  }
  items = await list(route + '/work-items/')
}
const epicDescription = select(items, 'epic-workitem:E11').description_html
// Plane normalizes CRLF in submitted HTML to LF.
assert.equal(epicDescription, '<pre>' + escapeHTML(epicOverview).replaceAll('\r\n', '\n') + '</pre>')
let count = 0
for (const story of stories) {
  const parent = select(items, 'story:' + story.id)
  assert.equal(parent.parent, epic.id)
  assert(parent.name.startsWith(story.id))
  assert(parent.description_html.includes('zalo-phase1-catalog-2026-11-14/decision.md'))
  const children = story.titles.map((title, index) => {
    const child = select(items, 'child:' + story.id + '-ac-' + (index + 1))
    assert.equal(child.parent, parent.id)
    assert.equal(child.name, story.id + ' - ' + title)
    assert(child.description_html.includes(escapeHTML(story.details[index])))
    assert(child.description_html.includes(escapeHTML(manifest.storyMappings[story.id].proofStatusNote)))
    return child
  })
  for (const item of [parent, ...children]) {
    assert(item.name.length < 80 && !/Tiêu chí chấp nhận \d+$/.test(item.name))
    assert.equal(item.state, states.find((candidate) => candidate.name === manifest.storyMappings[story.id].planeStateOverride)?.id)
    assert.equal(item.start_date, manifest.storyMappings[story.id].startDate)
    assert.equal(item.target_date, manifest.storyMappings[story.id].targetDate)
    assert.deepEqual(item.assignees, ['2792b34c-d5f0-481a-b561-48808098906b'])
    count += 1
  }
}
console.log(JSON.stringify({ checkedAt: new Date().toISOString(), checkedItems: count,
  stories: 10, childTasks: 60, epic: epic.name, states: 'US-097/098 active; US-099..106 planned',
  missingCount: 0, missingDates: 0, genericChildNames: 0, fullDetails: 'PASS',
  dateMeaning: 'Checkpoint, not delivery deadline' }, null, 2))
