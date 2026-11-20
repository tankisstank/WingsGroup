import config from '@payload-config'
import { createLocalReq, getPayload, type Payload } from 'payload'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { sql } from '@payloadcms/db-postgres'
import { up, down } from '@/migrations/20261119_130000_lead_idempotency'

const enabled = process.env.US077_CONTACT_TEST === 'true'
const postgres = process.env.DATABASE_URL?.startsWith('postgres')
let payload: Payload
let formID: number
let siteID: number
const key = () => randomUUID().replaceAll('-', '').padEnd(64, '0')
const data = (idempotencyKey?: string) => ({
  deliveryStatus: 'pending' as const,
  form: formID,
  site: siteID,
  idempotencyKey,
  submissionData: [{ field: 'name', value: 'US077 storage QA' }],
})

describe.skipIf(!enabled)('durable lead request storage', () => {
  beforeAll(async () => {
    const url = process.env.DATABASE_URL || ''
    if (postgres) {
      const target = new URL(url)
      if (target.host !== '127.0.0.1:57014' || target.pathname !== '/us077_contact') throw new Error('Local owned PostgreSQL only')
    } else if (!url.replaceAll('\\', '/').includes('/us077-shared-contact-20261119/durable-idempotency/bootstrap.sqlite')) {
      throw new Error('Run-owned SQLite bootstrap only')
    }
    payload = await getPayload({ config })
    const site = await payload.create({ collection: 'sites', context: { seed: true, disableRevalidate: true }, data: {
      code: `us077-storage-${randomUUID()}`, name: 'US077 storage QA', isActive: true,
      primaryDomain: `storage-${randomUUID()}.example.invalid`, defaultLocale: 'vi', supportedLocales: ['vi'],
    } })
    siteID = site.id
    const form = await payload.create({ collection: 'forms', context: { seed: true, disableRevalidate: true }, data: {
      site: siteID, title: 'US077 storage QA', fields: [], confirmationType: 'message',
      confirmationMessage: { root: {
        type: 'root', version: 1, direction: 'ltr', format: '', indent: 0,
        children: [{ type: 'paragraph', version: 1, children: [{ type: 'text', version: 1, text: 'QA received' }] }],
      } },
    } })
    formID = form.id
  }, 120_000)

  afterAll(async () => { await payload?.destroy() })

  it.skipIf(!postgres)('adds the key to a legacy table, up twice, down and up preserve records and uniqueness', async () => {
    const db = (payload.db as any).drizzle
    // Dedicated empty database only: the new field has no keyed records yet.
    const existing = await payload.count({ collection: 'form-submissions', overrideAccess: true, where: { idempotencyKey: { exists: true } } })
    expect(existing.totalDocs).toBe(0)
    const legacy = await payload.create({ collection: 'form-submissions', data: data(), overrideAccess: true })
    await db.execute(sql`ALTER TABLE "form_submissions" DROP COLUMN "idempotency_key"`)
    const args = { db } as never
    await up(args)
    await up(args)
    expect((await payload.findByID({ collection: 'form-submissions', id: legacy.id })).idempotencyKey).toBeNull()
    const requestKey = key()
    const saved = await payload.create({ collection: 'form-submissions', data: data(requestKey) })
    await down(args)
    await up(args)
    expect((await payload.findByID({ collection: 'form-submissions', id: saved.id })).idempotencyKey).toBe(requestKey)
    await expect(payload.create({ collection: 'form-submissions', data: data(requestKey) })).rejects.toThrow()
  })

  it('allows multiple legacy NULL rows and never backfills their keys', async () => {
    const records = []
    for (let index = 0; index < 2; index += 1) records.push(await payload.create({ collection: 'form-submissions', data: data() }))
    expect(records[0].id).not.toBe(records[1].id)
    for (const record of records) expect(record.idempotencyKey ?? null).toBeNull()
  })

  it('enforces uniqueness for competing creates on both supported adapters', async () => {
    const requestKey = key()
    const results = await Promise.allSettled([
      payload.create({ collection: 'form-submissions', data: data(requestKey) }),
      payload.create({ collection: 'form-submissions', data: data(requestKey) }),
    ])
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
    expect(results.filter(({ status }) => status === 'rejected')).toHaveLength(1)
    expect((await payload.count({ collection: 'form-submissions', where: { idempotencyKey: { equals: requestKey } } })).totalDocs).toBe(1)
  })

  it.skipIf(!postgres)('rejects a competing insert on two PostgreSQL connections after the winner commits', async () => {
    const pool = (payload.db as any).pool
    const first = await pool.connect()
    const second = await pool.connect()
    const requestKey = key()
    const insert = 'INSERT INTO form_submissions (site_id, form_id, idempotency_key, delivery_status, created_at, updated_at) VALUES ($1, $2, $3, $4, NOW(), NOW()) RETURNING id'
    const values = [siteID, formID, requestKey, 'pending']
    try {
      const [firstPID, secondPID] = await Promise.all([
        first.query('SELECT pg_backend_pid() AS pid'), second.query('SELECT pg_backend_pid() AS pid'),
      ])
      expect(firstPID.rows[0].pid).not.toBe(secondPID.rows[0].pid)
      await first.query('BEGIN')
      await second.query('BEGIN')
      await first.query(insert, values)
      const competing = second.query(insert, values).then(() => 'unexpected success', (error: { code: string }) => error.code)
      let blocked = false
      const deadline = Date.now() + 2000
      while (Date.now() < deadline) {
        const result = await pool.query('SELECT $1::int = ANY(pg_blocking_pids($2::int)) AS blocked', [firstPID.rows[0].pid, secondPID.rows[0].pid])
        blocked = result.rows[0].blocked
        if (blocked) break
        await new Promise((resolve) => setTimeout(resolve, 10))
      }
      expect(blocked, 'Second backend must wait on the winner before commit').toBe(true)
      await first.query('COMMIT')
      expect(await competing).toBe('23505')
      await second.query('ROLLBACK')
      expect((await payload.count({ collection: 'form-submissions', where: { idempotencyKey: { equals: requestKey } } })).totalDocs).toBe(1)
    } finally {
      await first.query('ROLLBACK')
      await second.query('ROLLBACK')
      first.release()
      second.release()
    }
  })

  it('keeps keys private and immutable through delivery updates and privileged local writes', async () => {
    const requestKey = key()
    const saved = await payload.create({ collection: 'form-submissions', data: data(requestKey) })
    await payload.update({ collection: 'form-submissions', id: saved.id, data: { deliveryStatus: 'queued' } })
    expect((await payload.findByID({ collection: 'form-submissions', id: saved.id })).idempotencyKey).toBe(requestKey)
    await expect(payload.update({ collection: 'form-submissions', id: saved.id, data: { idempotencyKey: key() }, overrideAccess: true })).rejects.toThrow()
    await expect(payload.update({ collection: 'form-submissions', id: saved.id, data: { idempotencyKey: null }, overrideAccess: true })).rejects.toThrow()
    const legacy = await payload.create({ collection: 'form-submissions', data: data() })
    await expect(payload.update({ collection: 'form-submissions', id: legacy.id, data: { idempotencyKey: requestKey }, overrideAccess: true })).rejects.toThrow()
    const user = await payload.create({ collection: 'users', data: {
      name: 'US077 privileged reader', email: `us077-${randomUUID()}@example.invalid`, password: randomUUID(), role: 'super-admin',
    } })
    const visible = await payload.findByID({ collection: 'form-submissions', id: saved.id, overrideAccess: false, user })
    expect(visible).not.toHaveProperty('idempotencyKey')
    const field = payload.config.collections.find(({ slug }) => slug === 'form-submissions')?.fields.find((field) => 'name' in field && field.name === 'idempotencyKey') as any
    expect(field.access.read({ req: { user } })).toBe(false)
    expect(field.access.create({ req: { user } })).toBe(false)
    expect(field.access.update({ req: { user } })).toBe(false)
    const endpoints = payload.config.collections.find(({ slug }) => slug === 'exports')?.endpoints || []
    const download = endpoints.find(({ path }) => path === '/download')
    expect(download).toBeDefined()
    for (const format of ['json', 'csv']) {
      const req = await createLocalReq({ user }, payload)
      req.json = async () => ({ data: {
        collectionSlug: 'form-submissions', format, name: 'US077 private-key export',
        where: { id: { equals: saved.id } },
      } })
      const response = await download!.handler(req)
      expect(response?.status).toBe(200)
      const exported = await response!.text()
      expect(exported).toContain('US077 storage QA')
      expect(exported).not.toContain(requestKey)
      if (format === 'json') expect(exported).not.toContain('idempotencyKey')
    }
  })
})
