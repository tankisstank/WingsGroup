import 'dotenv/config'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { createLocalReq, type PayloadRequest, type User } from 'payload'
import { sql } from '@payloadcms/db-postgres'
import { authoringLockKey, lockAuthoringTransaction } from '../src/tours/authoringLock'
import {
  assertOfficeReadback,
  buildSettingsPreimages,
  identity as siteIdentity,
  resolvePageSiteCode,
  canonicalJson,
  patchContactLeaf,
  sha256,
  TARGETS,
  validatePlan,
  type ProductionOfficePlan,
} from './lib/us096ProductionOffice'

const admin = {
  collection: 'users', createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString(),
  email: 'us096-production-office@internal.invalid', id: 0, role: 'super-admin' as const, sites: [],
} satisfies User & { collection: 'users' }

function args(): { command: string; values: Map<string, string> } {
  const [command, ...rest] = process.argv.slice(2)
  assert(['inventory', 'plan', 'apply', 'rollback'].includes(command), 'Use inventory|plan|apply|rollback')
  const values = new Map<string, string>()
  for (let index = 0; index < rest.length; index += 1) {
    const key = rest[index]
    assert(key.startsWith('--') && rest[index + 1] && !rest[index + 1].startsWith('--'), `Invalid argument ${key}`)
    assert(!values.has(key), `Duplicate argument ${key}`)
    values.set(key, rest[++index])
  }
  const allowed = command === 'inventory' ? ['--database-identity']
    : command === 'plan' ? ['--database-identity', '--out']
      : ['--database-identity', '--plan', '--plan-sha256', ...(command === 'apply' ? ['--snapshot'] : [])]
  for (const key of values.keys()) assert(allowed.includes(key), `Unexpected argument ${key}`)
  return { command, values }
}

function targetIdentity(): string {
  const raw = process.env.DATABASE_URL
  assert(raw, 'DATABASE_URL is required; SQLite/local database is not accepted')
  const url = new URL(raw)
  assert(['postgres:', 'postgresql:'].includes(url.protocol), 'PostgreSQL target required; SQLite is rejected')
  assert(process.env.PAYLOAD_DB_PUSH !== 'true', 'Schema push is forbidden')
  assert(!process.env.E09_PREVIEW_STORE_URL && !process.env.E09_PREVIEW_STORE_TOKEN, 'Remote preview database targets are forbidden')
  return `${url.hostname}${url.port ? `:${url.port}` : ''}/${decodeURIComponent(url.pathname.slice(1))}`
}

function required(values: Map<string, string>, name: string): string {
  const value = values.get(name)
  assert(value, `Missing required ${name}`)
  return value
}

function safeError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message.replace(/(postgres(?:ql)?:\/\/)[^\s@]+@/gi, '$1[redacted]@')
}

async function persistExclusive(filePath: string, value: unknown): Promise<void> {
  const target = path.resolve(filePath)
  await fs.mkdir(path.dirname(target), { recursive: true })
  const handle = await fs.open(target, 'wx')
  try {
    await handle.writeFile(JSON.stringify(value, null, 2), 'utf8')
    await handle.sync()
  } finally {
    await handle.close()
  }
}

async function readPlan(filePath: string, digest: string): Promise<ProductionOfficePlan> {
  const plan = JSON.parse(await fs.readFile(path.resolve(filePath), 'utf8')) as ProductionOfficePlan
  validatePlan(plan)
  assert.equal(plan.sha256, digest, 'Reviewed plan SHA256 does not match')
  return plan
}

async function main(): Promise<void> {
  const { command, values } = args()
  const identity = targetIdentity()
  assert.equal(required(values, '--database-identity'), identity, 'Target database identity mismatch')
  const { getPayload } = await import('payload')
  const config = (await import('@payload-config')).default
  const resolved = await config
  resolved.typescript.autoGenerate = false
  const payload = await getPayload({ config: resolved })
  try {
    const req = await createLocalReq({ user: admin, locale: 'vi', context: { disableRevalidate: true } }, payload)
    if (command === 'inventory' || command === 'plan') {
      const sites = await payload.find({ collection: 'sites', depth: 0, limit: 100, pagination: false, overrideAccess: true, req })
      const settings = await payload.find({ collection: 'site-settings', depth: 1, limit: 100, pagination: false, overrideAccess: true, req })
      const page = await payload.findByID({ collection: 'pages', id: TARGETS.pageID, locale: 'vi', fallbackLocale: false, draft: false, depth: 0, overrideAccess: true, req })
      assert(page, 'Target page not found')
      const pageSite = resolvePageSiteCode(page, sites.docs)
      assert.equal(pageSite, TARGETS.groupSite, 'Target page site mismatch')
      assert.equal(page.pathname, TARGETS.pagePath)
      assert.equal(page._status, 'published')
      const settingsPreimages = buildSettingsPreimages(settings.docs as Record<string, any>[], sites.docs as Record<string, any>[])
      const livePage = {
        id: page.id, site: typeof page.site === 'object' && page.site ? page.site.id : page.site,
        pathname: page.pathname, status: page._status, locale: 'vi' as const,
        updatedAt: String(page.updatedAt), layout: structuredClone(page.layout as unknown as Record<string, unknown>[]),
      }
      const afterLayout = patchContactLeaf(livePage.layout)
      const body = { version: 1 as const, databaseIdentity: identity, createdAt: new Date().toISOString(), settings: settingsPreimages, page: livePage, afterLayout }
      const plan: ProductionOfficePlan = { ...body, sha256: sha256(canonicalJson(body)) }
      validatePlan(plan)
      if (command === 'inventory') {
        process.stdout.write(`${JSON.stringify({ databaseIdentity: identity, siteCount: sites.docs.length, settingsCount: settings.docs.length, targetSettings: settingsPreimages, page: { id: livePage.id, pathname: livePage.pathname, status: livePage.status, locale: livePage.locale, updatedAt: livePage.updatedAt, targetTextCount: 1 } }, null, 2)}\n`)
      } else {
        const output = required(values, '--out')
        await persistExclusive(output, plan)
        process.stdout.write(`Plan prepared: ${path.resolve(output)}\nSHA256: ${plan.sha256}\nNo CMS changes were made.\n`)
      }
      return
    }

    const plan = await readPlan(required(values, '--plan'), required(values, '--plan-sha256'))
    assert.equal(plan.databaseIdentity, identity, 'Plan is bound to a different database')
    if (command === 'apply') await persistExclusive(required(values, '--snapshot'), plan)
    assert(payload.db && typeof payload.db.beginTransaction === 'function', 'PostgreSQL transaction adapter required')
    const readback = async () => {
      const freshSettings = await payload.find({ collection: 'site-settings', depth: 0, pagination: false, overrideAccess: true })
      const freshPage = await payload.findByID({ collection: 'pages', id: plan.page.id, locale: 'vi', fallbackLocale: false, draft: false, depth: 0, overrideAccess: true })
      assertOfficeReadback(freshSettings.docs, freshPage, plan, command === 'apply' ? 'apply' : 'rollback')
      process.stdout.write(`Payload readback verified at ${new Date().toISOString()}.\n`)
    }
    let committed = false
    const transactionID = await payload.db.beginTransaction()
    assert(transactionID, 'Failed to begin PostgreSQL transaction')
    req.transactionID = transactionID
    try {
      await lockAuthoringTransaction(req, authoringLockKey(String(plan.page.site)))
      const session = (payload.db as any).sessions?.[transactionID]
      assert(session?.db?.execute, 'PostgreSQL lock session unavailable')
      await session.db.execute(sql`SET LOCAL lock_timeout = '5s'`)
      await session.db.execute(sql`SET LOCAL statement_timeout = '30s'`)
      await session.db.execute(sql`SET LOCAL idle_in_transaction_session_timeout = '30s'`)
      for (const entry of plan.settings) await session.db.execute(sql`SELECT id FROM site_settings WHERE id = ${entry.id} FOR UPDATE`)
      await session.db.execute(sql`SELECT id FROM pages WHERE id = ${plan.page.id} FOR UPDATE`)
      const direction = command === 'apply' ? 'apply' : 'rollback'
      const sites = await payload.find({ collection: 'sites', depth: 0, limit: 100, pagination: false, overrideAccess: true, req })
      const settings = await payload.find({ collection: 'site-settings', depth: 1, limit: 100, pagination: false, overrideAccess: true, req })
      const livePage = await payload.findByID({ collection: 'pages', id: plan.page.id, locale: 'vi', fallbackLocale: false, draft: false, depth: 0, overrideAccess: true, req }) as any
      assert(livePage, 'Target page not found')
      const currentValues = plan.settings.map((entry) => {
        const current = settings.docs.find((item: any) => String(item.id) === String(entry.id)) as Record<string, any> | undefined
        assert(current, `Settings ${entry.id} missing`)
        assert.equal(String(siteIdentity(current)), String(entry.site), 'Settings site changed')
        return entry.field === 'travelOfficeAddress' ? current.travelOfficeAddress ?? null : current.wingsGroupV3?.legalIdentity?.travelOffice ?? null
      })
      for (const entry of plan.settings) {
        const site = sites.docs.find((item: any) => String(item.id) === String(entry.site)) as any
        assert(site && site.code === entry.code, 'Settings site identity changed')
      }
      assert.equal(String(livePage.site?.id ?? livePage.site), String(plan.page.site), 'Page site changed')
      assert.equal(livePage.pathname, plan.page.pathname)
      assert.equal(livePage._status, 'published')
      const allBefore = currentValues.every((value, index) => value === plan.settings[index].before) && canonicalJson(livePage.layout) === canonicalJson(plan.page.layout)
      const allAfter = currentValues.every((value) => value === 'Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội') && canonicalJson(livePage.layout) === canonicalJson(plan.afterLayout)
      if (command === 'apply' && allAfter || command === 'rollback' && allBefore) {
        await payload.db.commitTransaction(transactionID)
        committed = true
        delete req.transactionID
        await readback()
        process.stdout.write(`${command} no-op: exact owned values already match the requested state.\n`)
        return
      }
      assert(command === 'apply' ? allBefore : allAfter, 'Compare-and-stop: target is neither the complete preimage nor postimage')
      if (command === 'apply') assert.equal(String(livePage.updatedAt), plan.page.updatedAt, 'Compare-and-stop: page updatedAt changed')
      for (const preimage of plan.settings) {
        const current = settings.docs.find((entry: any) => String(entry.id) === String(preimage.id)) as Record<string, any> | undefined
        assert(current, `Settings ${preimage.id} missing`)
        const site = sites.docs.find((entry: any) => String(entry.id) === String(preimage.site)) as any
        assert(site && site.code === preimage.code, 'Settings site identity changed')
        const expected = direction === 'apply' ? preimage.before : preimage.code === 'wings-group'
          ? 'Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội' : 'Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội'
        const fieldValue = preimage.field === 'travelOfficeAddress' ? current.travelOfficeAddress
          : current.wingsGroupV3?.legalIdentity?.travelOffice
        assert.equal(fieldValue ?? null, expected, `Compare-and-stop: ${preimage.code} office field changed`)
        if (direction === 'apply') assert.equal(String(current.updatedAt), preimage.updatedAt, `Compare-and-stop: ${preimage.code} settings updatedAt changed`)
        const patch = preimage.field === 'travelOfficeAddress'
          ? { travelOfficeAddress: direction === 'apply' ? 'Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội' : preimage.before }
          : { wingsGroupV3: { ...current.wingsGroupV3, legalIdentity: { ...current.wingsGroupV3?.legalIdentity, travelOffice: direction === 'apply' ? 'Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội' : preimage.before } } }
        await payload.update({ collection: 'site-settings', id: preimage.id, data: patch as never, overrideAccess: true, overrideLock: false, req, context: { us096ProductionOffice: true, disableRevalidate: true } })
      }
      assert.equal(String(livePage.site?.id ?? livePage.site), String(plan.page.site), 'Page site changed')
      assert.equal(livePage.pathname, plan.page.pathname)
      assert.equal(livePage._status, 'published')
      if (direction === 'apply') assert.equal(String(livePage.updatedAt), plan.page.updatedAt, 'Compare-and-stop: page updatedAt changed')
      const published = await payload.findByID({ collection: 'pages', id: plan.page.id, locale: 'vi', fallbackLocale: false, draft: false, depth: 0, overrideAccess: true, req })
      const draft = await payload.findByID({ collection: 'pages', id: plan.page.id, locale: 'vi', fallbackLocale: false, draft: true, depth: 0, overrideAccess: true, req })
      if (draft) {
        const content = (page: any) => Object.fromEntries(
          ['title', 'hero', 'layout', 'meta', 'pathname', 'slug', 'parentPage', 'relatedPages', '_status']
            .map((field) => [field, page?.[field] ?? null]),
        )
        assert.equal(canonicalJson(content(draft)), canonicalJson(content(published)), 'Draft conflict: preserving latest page draft')
      }
      const nextLayout = direction === 'apply' ? plan.afterLayout : plan.page.layout
      const expectedLayout = direction === 'apply' ? plan.page.layout : plan.afterLayout
      assert.equal(canonicalJson(livePage.layout), canonicalJson(expectedLayout), 'Compare-and-stop: page content changed')
      await payload.update({ collection: 'pages', id: plan.page.id, locale: 'vi', data: { layout: nextLayout } as never, draft: false, overrideAccess: true, overrideLock: false, req, context: { us096ProductionOffice: true, disableRevalidate: true } })
      await payload.db.commitTransaction(transactionID)
      committed = true
      delete req.transactionID
      await readback()
      process.stdout.write(`Next path invalidation requires the coordinated release runtime/cache gate; this standalone CLI cannot run revalidatePath.\n`)
      process.stdout.write(`${direction} committed atomically for exactly 2 settings fields and page ${plan.page.id}/VI.\n`)
    } catch (error) {
      if (!committed) await payload.db.rollbackTransaction(transactionID)
      throw error
    }
  } finally {
    // The adapter reserves a startup client; explicit CLI exit follows all awaited DB work.
    void payload.destroy()
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().then(() => process.exit(0)).catch((error) => {
    process.stderr.write(`US096 production-office command failed: ${safeError(error)}\n`)
    process.exit(1)
  })
}
