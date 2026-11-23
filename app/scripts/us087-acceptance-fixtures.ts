import 'dotenv/config'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { createLocalReq, getPayload } from 'payload'
import type { WingsGroupEcosystemBlock } from '../src/payload-types'
import { legacyColumns, readUs087Fixture, readUs087History } from './us087-acceptance-rehearsal'

const databaseURL = 'postgresql://e2e:e2e@127.0.0.1:5592/wings_us092_us087_test'
const database = new URL(process.env.DATABASE_URL || '')
assert.equal(database.protocol, 'postgresql:')
assert.equal(database.hostname, '127.0.0.1')
assert.equal(database.port, '5592')
assert.equal(database.pathname, '/wings_us092_us087_test')
assert.equal(database.username, 'e2e')
assert.equal(database.password, 'e2e')
assert(!database.search && !database.hash)
assert.equal(process.env.PAYLOAD_DB_PUSH, 'false')
assert.notEqual(process.env.PAYLOAD_DROP_DATABASE, 'true')
assert(!process.env.E09_PREVIEW_STORE_URL && !process.env.E09_PREVIEW_STORE_TOKEN)
Object.assign(process.env, {
  DATABASE_URL: databaseURL,
  PAYLOAD_SKIP_LOCAL_SQLITE_REPAIR: 'true',
  US087_DISPOSABLE_DATABASE: 'true',
  PLAYWRIGHT_BASE_URL: 'http://localhost:3192',
  US087_E2E_EDITOR_EMAIL: 'us087-editor@example.invalid',
  US087_E2E_EDITOR_PASSWORD: 'local-us087-acceptance-only',
  US087_E2E_PUBLIC_PATH: '/he-sinh-thai',
})

const { default: config } = await import('../src/payload.config')
const payload = await getPayload({ config })
const require = createRequire(import.meta.url)
const { Pool } = createRequire(require.resolve('@payloadcms/db-postgres'))('pg')
const pool = new Pool({ connectionString: databaseURL })
try {
  const identity = await pool.query('SELECT current_database() AS database, current_user AS username')
  assert.equal(identity.rows[0].database, 'wings_us092_us087_test')
  assert.equal(identity.rows[0].username, 'e2e')
  const context = { seed: true, disableRevalidate: true }
  const administrators = await payload.find({ collection: 'users', where: { role: { equals: 'super-admin' } }, limit: 1 })
  assert(administrators.docs[0], 'Disposable seed administrator required')
  const req = await createLocalReq({ context, user: administrators.docs[0] }, payload)
  const sites = await payload.find({
    collection: 'sites', depth: 0, limit: 2,
    where: { code: { equals: 'wings-group' } },
  })
  assert.equal(sites.docs.length, 1)
  const site = sites.docs[0]
  assert.equal(site.id, 1)
  const pages = await payload.find({
    collection: 'pages', depth: 0, locale: 'vi', limit: 100,
    where: { site: { equals: site.id } },
  })
  const source = pages.docs.find((page) =>
    page.pathname !== '/us087-acceptance' &&
    page.layout?.filter((block) => block.blockType === 'wingsGroupEcosystem').length === 1,
  )
  assert(source, 'A seeded ecosystem page is required')
  const ecosystem = structuredClone(source.layout.find(
    (block) => block.blockType === 'wingsGroupEcosystem',
  )) as WingsGroupEcosystemBlock
  // A copied block receives fresh row IDs instead of sharing source identifiers.
  const freshRows = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(freshRows)
    if (!value || typeof value !== 'object') return value
    return Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'id')
      .map(([key, item]) => [key, freshRows(item)]))
  }
  const block = freshRows(ecosystem) as WingsGroupEcosystemBlock
  assert(block.profiles.length >= 2)
  const wingsPlus = block.profiles.filter((profile) => profile.brandKey === 'wingsplus')
  const wingsGo = block.profiles.filter((profile) => profile.brandKey === 'wingsgo')
  assert.equal(wingsPlus.length, 1)
  assert.equal(wingsGo.length, 1)
  wingsPlus[0].cta = {
    label: 'US087 WingsPlus website',
    state: 'approved-deep-link',
    url: 'https://wingsplus.example.invalid/us087',
    contactPath: '/lien-he#contact-form',
  }
  wingsGo[0].cta = {
    label: 'Trao đổi với chuyên viên',
    state: 'contact-fallback',
    contactPath: '/lien-he#contact-form',
  }
  const existing = pages.docs.filter((page) => page.pathname === '/he-sinh-thai')
  assert(existing.length <= 1)
  const data = {
    _status: 'published' as const,
    title: 'US087 acceptance fixture',
    site: site.id,
    slug: 'he-sinh-thai',
    pathname: '/he-sinh-thai',
    wingsGroupRoute: source.wingsGroupRoute,
    hero: { type: 'none' as const },
    layout: [block],
  }
  const page = existing[0]
    ? await payload.update({ collection: 'pages', id: existing[0].id, data, depth: 0, locale: 'vi', req, context })
    : await payload.create({ collection: 'pages', data, depth: 0, locale: 'vi', req, context })
  await payload.update({
    collection: 'pages', id: page.id, locale: 'vi', draft: true, req, context,
    data: { title: data.title, layout: page.layout, _status: 'draft' },
  })
  const versions = await payload.findVersions({
    collection: 'pages', depth: 0, locale: 'vi', limit: 50, sort: '-updatedAt',
    where: { parent: { equals: page.id } },
  })
  const baseline = versions.docs.find((version) => version.version._status === 'draft')
  assert(baseline, 'Matching draft baseline missing')
  assert.equal(baseline.version.title, data.title)
  assert.deepEqual(baseline.version.layout, page.layout)
  const users = await payload.find({
    collection: 'users', depth: 0, limit: 2,
    where: { email: { equals: process.env.US087_E2E_EDITOR_EMAIL } },
  })
  assert(users.docs.length <= 1)
  const userData = {
    email: process.env.US087_E2E_EDITOR_EMAIL!,
    password: process.env.US087_E2E_EDITOR_PASSWORD!,
    name: 'US087 acceptance editor',
    role: 'editor' as const,
    sites: [site.id],
  }
  const editor = users.docs[0]
    ? await payload.update({ collection: 'users', id: users.docs[0].id, data: userData, req })
    : await payload.create({ collection: 'users', data: userData, req })
  assert.equal(editor.role, 'editor')
  assert.deepEqual(editor.sites?.map((entry) => typeof entry === 'object' ? entry.id : entry), [1])
  const restoreEmail = 'us087-restorer@example.invalid'
  const restorers = await payload.find({
    collection: 'users', where: { email: { equals: restoreEmail } }, limit: 2,
  })
  assert(restorers.docs.length <= 1)
  const restoreData = {
    email: restoreEmail,
    password: 'local-us087-restore-only',
    name: 'US087 disposable version restorer',
    role: 'super-admin' as const,
  }
  if (restorers.docs[0]) {
    await payload.update({ collection: 'users', id: restorers.docs[0].id, data: restoreData, req })
  } else {
    await payload.create({ collection: 'users', data: restoreData, req })
  }
  for (const column of legacyColumns) {
    const updated: { rowCount: number | null } = await pool.query(`
      UPDATE _wg_eco_profiles_v AS profiles SET ${column} = $1
      FROM _wg_ecosystem_v AS ecosystem, _pages_v AS versions
      WHERE profiles._parent_id = ecosystem.id AND ecosystem._parent_id = versions.id
        AND versions.id = $2 AND versions.parent_id = $3
        AND profiles.brand_key = 'wingsplus' AND profiles._locale = 'vi'
      RETURNING profiles.id
    `, [`us087-history-${column}`, baseline.id, page.id])
    assert.equal(updated.rowCount, 1, `Sentinel update scope mismatch: ${column}`)
  }
  Object.assign(process.env, {
    US087_E2E_PAGE_ID: String(page.id),
    US087_E2E_BASELINE_VERSION_ID: String(baseline.id),
  })
  const fixture = readUs087Fixture()
  const history = await readUs087History(fixture)
  const loginResponse = await fetch(`${fixture.origin}/api/users/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: fixture.email, password: fixture.password }),
  })
  assert.equal(loginResponse.status, 200, await loginResponse.text().then((body) => {
    assert(body.includes('token'), 'Login response missing token')
    return 'Dedicated editor login must succeed'
  }))
  const login = await payload.login({ collection: 'users', data: {
    email: fixture.email, password: fixture.password,
  } })
  const headers = { Authorization: `JWT ${login.token}` }
  for (const suffix of [
    `/api/pages/${page.id}?locale=vi&depth=0&draft=true`,
    `/api/pages/versions/${baseline.id}?locale=vi&depth=0`,
  ]) {
    const response = await fetch(`${fixture.origin}${suffix}`, { headers })
    assert.equal(response.status, 200)
    const json = await response.json()
    const document = json.version || json
    assert.equal(document.title, data.title)
    const profiles = document.layout.find(
      (entry: WingsGroupEcosystemBlock) => entry.blockType === 'wingsGroupEcosystem',
    ).profiles
    const cta = profiles.find((profile: { brandKey: string }) => profile.brandKey === 'wingsplus').cta
    assert.equal(cta.url, wingsPlus[0].cta.url)
    assert.equal(cta.label, wingsPlus[0].cta.label)
    for (const field of ['owner', 'httpEvidence', 'canonicalEvidence', 'trackingEvidence', 'ownerApprovalEvidence']) {
      assert(!Object.hasOwn(cta, field), `Removed field leaked: ${field}`)
    }
  }
  const published = await payload.findByID({ collection: 'pages', id: page.id, draft: false, locale: 'vi', depth: 0 })
  assert.equal(published._status, 'published')
  assert.deepEqual(published.layout, baseline.version.layout)
  const envKeys = [
    'DATABASE_URL', 'PAYLOAD_DB_PUSH', 'PAYLOAD_SKIP_LOCAL_SQLITE_REPAIR',
    'US087_DISPOSABLE_DATABASE', 'PLAYWRIGHT_BASE_URL', 'US087_E2E_EDITOR_EMAIL',
    'US087_E2E_EDITOR_PASSWORD', 'US087_E2E_PAGE_ID', 'US087_E2E_BASELINE_VERSION_ID',
    'US087_E2E_PUBLIC_PATH',
  ]
  const artifactDirectory = new URL('../artifacts/', import.meta.url)
  await mkdir(artifactDirectory, { recursive: true })
  const envPath = fileURLToPath(new URL('us087-fixture.env', artifactDirectory))
  await writeFile(envPath, envKeys.map((key) => `${key}=${process.env[key]}`).join('\n') + '\n')
  console.log(JSON.stringify({
    checkedAt: new Date().toISOString(), pageID: page.id, baselineVersionID: baseline.id,
    editorID: editor.id, siteID: site.id, sourcePageID: source.id,
    historyRows: history.rows.length, readUs087History: 'PASS',
    apiPageAndVersion: 'PASS', publishedAndDraftMatch: 'PASS',
    publicPath: fixture.publicPath, envPath,
  }, null, 2))
} finally {
  await pool.end()
  await payload.destroy()
}


process.exit(0)
