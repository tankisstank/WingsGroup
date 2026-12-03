import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { realpathSync, statSync } from 'node:fs'
import path from 'node:path'
import {
  assertOfficePreimage,
  findOfficeMentions,
  officeFields,
  officePatch,
  planOfficeChanges,
  readOfficeField,
  type OfficeChange,
} from './lib/us096OfficeAddress'

// Deliberately local-only. Production authorization must not be inferred from this tool.
assert.equal(process.env.US096_DISPOSABLE_DATABASE, 'true', 'Disposable DB opt-in required')
const databaseURL = process.env.DATABASE_URL || ''
assert(databaseURL.startsWith('file:'), 'Only isolated local SQLite is supported')
const databasePath = realpathSync(databaseURL.slice(5))
const evidenceRoot = realpathSync(path.resolve('../us096-implementation-20261111'))
assert.equal(path.dirname(databasePath), evidenceRoot, 'Database must be in US096 evidence directory')
assert(/us096.*test\.db$/u.test(path.basename(databasePath)), 'US096 test database required')
assert.equal(statSync(databasePath).nlink, 1, 'Hard-linked database forbidden')
assert.equal(process.env.PAYLOAD_DB_PUSH, 'false', 'Schema push forbidden')
assert.equal(process.env.PAYLOAD_SKIP_LOCAL_SQLITE_REPAIR, 'true', 'Implicit schema repair forbidden')
assert(!process.env.REDIS_URL, 'Shared Redis forbidden')
assert(!process.env.E09_PREVIEW_STORE_URL && !process.env.E09_PREVIEW_STORE_TOKEN,
  'Remote preview database forbidden')
const mode = process.argv[2] || 'inventory'
assert(['inventory', 'apply', 'rollback'].includes(mode), 'Expected inventory/apply/rollback')
const snapshotPath = path.join(evidenceRoot, 'office-snapshot.json')
const { getPayload, createLocalReq } = await import('payload')
const { default: config } = await import('../src/payload.config')
const { sqliteAdapter } = await import('@payloadcms/db-sqlite')
const isolatedConfig = await config
isolatedConfig.db = { ...sqliteAdapter({ client: { url: databaseURL }, push: false,
  busyTimeout: 30000, transactionOptions: { behavior: 'immediate' } }), allowIDOnCreate: false, name: 'sqlite' }
const payload = await getPayload({ config: isolatedConfig })
const req = await createLocalReq({
  user: { id: 0, collection: 'users', role: 'super-admin', email: 'us096-local@example.invalid' } as never,
}, payload)
try {
  const sites = (await payload.find({ collection: 'sites', depth: 0, pagination: false,
    limit: 1000, overrideAccess: true, req })).docs
  const settings = (await payload.find({ collection: 'site-settings', depth: 0, pagination: false,
    limit: 1000, locale: 'all', fallbackLocale: false, overrideAccess: true, req })).docs
  assert(sites.length < 1000 && settings.length < 1000, 'Inventory truncated')
  const mentions: Array<Record<string, unknown>> = []
  const exceptions: Array<Record<string, unknown>> = []
  for (const document of settings) {
    for (const mention of findOfficeMentions(document)) {
      mentions.push({ collection: 'site-settings', id: document.id, ...mention })
      if (!(officeFields as readonly string[]).includes(mention.path)) {
        exceptions.push({ collection: 'site-settings', id: document.id, ...mention })
      }
    }
  }
  for (const site of sites) {
    for (const draft of [false, true]) {
      const pages = (await payload.find({ collection: 'pages', depth: 0, pagination: false,
        limit: 1000, locale: 'all', fallbackLocale: false, draft, overrideAccess: true,
        where: { site: { equals: site.id } }, req })).docs
      assert(pages.length < 1000, 'Page inventory truncated')
      for (const page of pages) {
        for (const mention of findOfficeMentions(page)) {
          exceptions.push({ collection: 'pages', id: page.id, pathname: page.pathname,
            view: draft ? 'latest-draft' : 'persisted',
            status: page._status, site: site.code, ...mention })
        }
      }
    }
  }
  const inventory = { createdAt: new Date().toISOString(), databasePath,
    sites: sites.map((site) => ({ id: site.id, code: site.code, locales: site.supportedLocales,
      defaultLocale: site.defaultLocale })), settingsCount: settings.length,
    mentions, exceptions, changes: planOfficeChanges(settings, sites),
    limits: ['Local inventory only; not production', 'Unknown page/text mentions require manual review',
      'Address fields are nonlocalized; CMS labels/content elsewhere are not rewritten'] }
  await writeFile(path.join(evidenceRoot, 'office-inventory.json'), JSON.stringify(inventory, null, 2))
  const exceptionsHash = createHash('sha256').update(JSON.stringify(exceptions)).digest('hex')
  console.log(JSON.stringify({ exceptionsHash }))
  if (mode === 'inventory') {
    console.log(JSON.stringify({ mode, settings: settings.length, changes: inventory.changes.length,
      exceptions: exceptions.length }))
  } else {
    // The settings-only rehearsal cannot silently accept or rewrite other CMS surfaces.
    assert(exceptions.length === 0 || process.env.US096_REVIEWED_EXCEPTIONS_SHA256 === exceptionsHash,
      'Unreviewed office mentions block mutation; provide exact reviewed inventory hash')
    let changes: OfficeChange[]
    if (mode === 'apply') {
      changes = inventory.changes
      await writeFile(snapshotPath, JSON.stringify({ databasePath, changes, createdAt: inventory.createdAt }, null, 2),
        { flag: 'wx' })
    } else {
      const snapshot = JSON.parse(await readFile(snapshotPath, 'utf8'))
      assert.equal(snapshot.databasePath, databasePath, 'Snapshot belongs to another database')
      changes = snapshot.changes
      assert(Array.isArray(changes), 'Invalid snapshot')
      for (const change of changes) {
        assert((officeFields as readonly string[]).includes(change.field), 'Unknown snapshot field')
      }
    }
    const transactionID = await payload.db.beginTransaction()
    assert(transactionID != null, 'Database transaction required')
    req.transactionID = transactionID
    try {
      for (const change of changes) {
        const document = await payload.findByID({ collection: 'site-settings', id: change.id,
          depth: 0, overrideAccess: true, req })
        assertOfficePreimage(document, change, mode === 'rollback')
        await payload.update({ collection: 'site-settings', id: change.id, overrideAccess: true, req,
          data: officePatch(document, change, mode === 'rollback') })
      }
      await payload.db.commitTransaction(transactionID)
      delete req.transactionID
    } catch (error) {
      await payload.db.rollbackTransaction(transactionID)
      throw error
    }
    for (const change of changes) {
      const fresh = await payload.findByID({ collection: 'site-settings', id: change.id,
        depth: 0, overrideAccess: true, req })
      assert.equal(readOfficeField(fresh, change.field), mode === 'rollback' ? change.before : change.after,
        'Committed office readback mismatch')
    }
    console.log(JSON.stringify({ mode, changed: changes.length, readbackVerified: true, snapshotPath }))
  }
} finally {
  await payload.destroy()
}
