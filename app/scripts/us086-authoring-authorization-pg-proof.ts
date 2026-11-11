import assert from 'node:assert/strict'

import { postgresAdapter, sql } from '@payloadcms/db-postgres'
import { buildConfig, createLocalReq, getPayload, type CollectionConfig } from 'payload'

import { contentCreateAccess } from '../src/access/roles'
import { siteManagerScopedAccess, siteScopedAccess } from '../src/access/siteScope'
import { authoringLockKey, lockTourAuthoringOperation } from '../src/tours/authoringLock'

const databaseURL =
  process.env.DATABASE_URL ||
  'postgresql://userauthz:disposable-only@127.0.0.1:5599/us086_authz_test'
const parsedDatabaseURL = new URL(databaseURL)
assert.equal(parsedDatabaseURL.hostname, '127.0.0.1', 'Proof must use the disposable loopback DB')
assert.equal(parsedDatabaseURL.port, '5599', 'Proof must use port 5599')
assert.equal(parsedDatabaseURL.pathname, '/us086_authz_test', 'Proof must use the disposable DB')

process.env.DATABASE_URL = databaseURL
;(process.env as Record<string, string | undefined>).NODE_ENV = 'test'
process.env.PAYLOAD_SECRET = 'us086-authoring-authorization-disposable-secret'

type ProofUser = {
  collection: 'users'
  id: number
  role: 'super-admin' | 'site-manager' | 'editor'
  sites: number[]
}

type LockRow = {
  classid: number
  objid: number
  granted: boolean
  pid: number
}

const users: CollectionConfig = {
  slug: 'users',
  auth: true,
  fields: [],
}

const tourProducts: CollectionConfig = {
  slug: 'tour-products',
  access: {
    create: contentCreateAccess,
    read: siteScopedAccess(),
    update: siteScopedAccess(),
    delete: siteManagerScopedAccess(),
  },
  fields: [
    { name: 'site', required: true, type: 'number' },
    { name: 'title', required: true, type: 'text' },
  ],
  hooks: {
    beforeOperation: [lockTourAuthoringOperation],
  },
  versions: {
    drafts: true,
  },
}

const config = buildConfig({
  admin: { user: 'users' },
  typescript: { autoGenerate: false },
  collections: [users, tourProducts],
  db: postgresAdapter({
    pool: {
      connectionString: databaseURL,
      connectionTimeoutMillis: 5000,
      max: 10,
    },
    push: true,
  }),
  secret: process.env.PAYLOAD_SECRET,
})

const log = (step: string, details: Record<string, unknown> = {}) => {
  console.log(JSON.stringify({ at: new Date().toISOString(), step, ...details }))
}

const errorStatus = (error: unknown) => {
  const candidate = error as { status?: number; statusCode?: number } | undefined
  return candidate?.status ?? candidate?.statusCode
}

const errorMessage = (error: unknown) =>
  String((error as { message?: string })?.message || error).slice(0, 180)

const delay = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds))

const user = (role: ProofUser['role'], sites: number[] = [1]): ProofUser => ({
  collection: 'users',
  id: role === 'super-admin' ? 1 : role === 'site-manager' ? 2 : 3,
  role,
  sites,
})

const relationID = (value: unknown): string | null => {
  if (typeof value === 'string' && value.trim()) return value
  if (typeof value === 'number' && Number.isInteger(value)) return String(value)
  if (value && typeof value === 'object' && 'id' in value) {
    return relationID(value.id)
  }
  return null
}

const run = async () => {
  const payload = await getPayload({ config })
  const database = payload.db as any
  const raw = async (query: ReturnType<typeof sql>) => {
    const result = await database.drizzle.execute(query)
    return (Array.isArray(result) ? result : result.rows || []) as Array<Record<string, unknown>>
  }
  const advisoryLocks = () =>
    raw(sql`
    SELECT pid, granted, classid::bigint AS classid, objid::bigint AS objid
    FROM pg_locks
    WHERE locktype = 'advisory'
    ORDER BY pid, granted
  `)
  const lockHash = async (key: string) => {
    const [row] = await raw(sql`SELECT hashtext(${key})::bigint AS hash`)
    return Number(row.hash)
  }
  const lockMatches = (row: LockRow, hash: number) => {
    const unsigned = hash < 0 ? hash + 4294967296 : hash
    return [row.classid, row.objid].some((value) => {
      const numberValue = Number(value)
      return numberValue === hash || numberValue === unsigned
    })
  }
  const holdLock = async (key: string) => {
    const client = await database.pool.connect()
    await client.query('BEGIN')
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [key])
    return client
  }
  const request = async (currentUser: ProofUser | null, context?: Record<string, unknown>) =>
    createLocalReq(
      {
        context,
        user: (currentUser || undefined) as never,
      },
      payload,
    )
  const ownedIDs: Array<number | string> = []
  const createFixture = async (site: number, title: string) => {
    const fixture = await payload.create({
      collection: 'tour-products',
      data: { site, title } as never,
      draft: false,
      overrideAccess: true,
      req: await request(user('super-admin', [])),
    })
    ownedIDs.push(fixture.id)
    return fixture
  }
  const read = async (id: number | string) =>
    payload.findByID({
      collection: 'tour-products',
      depth: 0,
      id,
      overrideAccess: true,
      req: await request(user('super-admin', [])),
    })
  const expectDeniedWithoutForeignWait = async (
    label: string,
    action: () => Promise<unknown>,
    foreignHash: number,
  ) => {
    const holder = await holdLock(authoringLockKey('2'))
    try {
      const before = (await advisoryLocks()) as unknown as LockRow[]
      assert.ok(before.some((row) => row.granted && lockMatches(row, foreignHash)))
      let settled = false
      let outcome: { value?: unknown; error?: unknown } = {}
      const started = Date.now()
      const operation = action().then(
        (value) => {
          settled = true
          outcome = { value }
        },
        (error) => {
          settled = true
          outcome = { error }
        },
      )
      let observedForeignWait = false
      while (!settled && Date.now() - started < 2000) {
        const waiting = ((await advisoryLocks()) as unknown as LockRow[]).filter(
          (row) => !row.granted && lockMatches(row, foreignHash),
        )
        if (waiting.length) {
          observedForeignWait = true
          break
        }
        await delay(20)
      }
      await operation
      assert.equal(errorStatus(outcome.error), 403, `${label} did not return 403`)
      assert.equal(outcome.value, undefined, `${label} unexpectedly succeeded`)
      assert.equal(observedForeignWait, false, `${label} attempted the foreign advisory lock`)
      assert.ok(Date.now() - started < 1500, `${label} was not rejected before lock acquisition`)
      const after = (await advisoryLocks()) as unknown as LockRow[]
      assert.equal(
        after.filter((row) => !row.granted && lockMatches(row, foreignHash)).length,
        0,
        `${label} left a foreign advisory wait`,
      )
      log(label, { status: errorStatus(outcome.error), elapsedMs: Date.now() - started })
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined)
      holder.release()
    }
  }

  try {
    const foreignHash = await lockHash(authoringLockKey('2'))
    const ownSingle = await createFixture(1, 'single-own')
    const foreignSingle = await createFixture(2, 'single-foreign')
    const ownBulkUpdate = await createFixture(1, 'bulk-update')
    const foreignBulkUpdate = await createFixture(2, 'bulk-update')
    const ownBulkDelete = await createFixture(1, 'bulk-delete')
    const foreignBulkDelete = await createFixture(2, 'bulk-delete')
    const ownLocked = await createFixture(1, 'lock-own')
    const foreignRestore = await createFixture(2, 'restore-foreign')
    await payload.update({
      collection: 'tour-products',
      data: { title: 'restore-foreign-v2' },
      id: foreignRestore.id,
      overrideAccess: true,
      req: await request(user('super-admin', [])),
    })
    const versions = await payload.findVersions({
      collection: 'tour-products',
      limit: 100,
      locale: 'all',
      overrideAccess: true,
      pagination: false,
      req: await request(user('super-admin', [])),
    })
    const foreignVersion = versions.docs.find(
      (version: any) => String(relationID(version.parent)) === String(foreignRestore.id),
    ) as any
    assert.ok(foreignVersion, 'Foreign fixture did not produce a Payload version')
    assert.equal(String(relationID(foreignVersion.version?.site)), '2')
    log('fixtures', {
      ownSingle: ownSingle.id,
      foreignSingle: foreignSingle.id,
      foreignVersion: foreignVersion.id,
    })

    await expectDeniedWithoutForeignWait(
      'anonymous-update',
      async () =>
        payload.update({
          collection: 'tour-products',
          data: { title: 'must-not-write' },
          id: ownSingle.id,
          overrideAccess: false,
          req: await request(null),
        }),
      foreignHash,
    )
    await expectDeniedWithoutForeignWait(
      'anonymous-delete',
      async () =>
        payload.delete({
          collection: 'tour-products',
          id: ownSingle.id,
          overrideAccess: false,
          req: await request(null),
        }),
      foreignHash,
    )
    await expectDeniedWithoutForeignWait(
      'context-flag-bypass',
      async () =>
        payload.update({
          collection: 'tour-products',
          context: { seed: true, wingsGoAuthoring: true },
          data: { title: 'must-not-write' },
          id: ownSingle.id,
          overrideAccess: false,
          req: await request(null, { seed: true, wingsGoAuthoring: true }),
        }),
      foreignHash,
    )
    await expectDeniedWithoutForeignWait(
      'cross-site-update',
      async () =>
        payload.update({
          collection: 'tour-products',
          data: { title: 'must-not-write' },
          id: foreignSingle.id,
          overrideAccess: false,
          req: await request(user('editor')),
        }),
      foreignHash,
    )
    await expectDeniedWithoutForeignWait(
      'cross-site-delete',
      async () =>
        payload.delete({
          collection: 'tour-products',
          id: foreignSingle.id,
          overrideAccess: false,
          req: await request(user('site-manager')),
        }),
      foreignHash,
    )
    await expectDeniedWithoutForeignWait(
      'cross-site-restore-version',
      async () =>
        payload.restoreVersion({
          collection: 'tour-products',
          id: foreignVersion.id,
          overrideAccess: false,
          req: await request(user('editor')),
        }),
      foreignHash,
    )

    const bulkUpdate = await payload.update({
      collection: 'tour-products',
      data: { title: 'bulk-update-own-only' },
      overrideAccess: false,
      req: await request(user('editor')),
      where: { title: { equals: 'bulk-update' } },
    })
    assert.equal(bulkUpdate.docs.length, 1, 'Bulk update did not select exactly one own-site row')
    assert.equal((await read(ownBulkUpdate.id)).title, 'bulk-update-own-only')
    assert.equal((await read(foreignBulkUpdate.id)).title, 'bulk-update')
    log('bulk-update-own-only', { updated: bulkUpdate.docs.map((doc: any) => doc.id) })

    const bulkDelete = await payload.delete({
      collection: 'tour-products',
      overrideAccess: false,
      req: await request(user('site-manager')),
      where: { title: { equals: 'bulk-delete' } },
    })
    assert.equal(bulkDelete.docs.length, 1, 'Bulk delete did not select exactly one own-site row')
    assert.equal((await read(foreignBulkDelete.id)).title, 'bulk-delete')
    await assert.rejects(() => read(ownBulkDelete.id))
    const foreignOnlyBulk = await payload.delete({
      collection: 'tour-products',
      overrideAccess: false,
      req: await request(user('site-manager')),
      where: { id: { equals: foreignBulkDelete.id } },
    })
    assert.equal(foreignOnlyBulk.docs.length, 0, 'Foreign-only bulk delete was not empty')
    assert.equal((await read(foreignBulkDelete.id)).title, 'bulk-delete')
    log('bulk-delete-own-only', { deleted: bulkDelete.docs.map((doc: any) => doc.id) })

    const ownHash = await lockHash(authoringLockKey('1'))
    const holder = await holdLock(authoringLockKey('1'))
    let holderCommitted = false
    try {
      let settled = false
      const started = Date.now()
      const ownWrite = payload
        .update({
          collection: 'tour-products',
          data: { title: 'lock-own-updated' },
          id: ownLocked.id,
          overrideAccess: false,
          req: await request(user('editor')),
        })
        .then(
          (value) => {
            settled = true
            return value
          },
          (error) => {
            settled = true
            throw error
          },
        )
      let sawWaiting = false
      while (!settled && Date.now() - started < 2000) {
        const locks = (await advisoryLocks()) as unknown as LockRow[]
        if (locks.some((row) => !row.granted && lockMatches(row, ownHash))) {
          sawWaiting = true
          break
        }
        await delay(20)
      }
      assert.equal(sawWaiting, true, 'Own-site writer did not wait on the PostgreSQL advisory lock')
      log('own-site-advisory-wait', {
        waiting: true,
        locks: (await advisoryLocks()).filter((row: any) => !row.granted),
      })
      await holder.query('COMMIT')
      holderCommitted = true
      const ownWriteResult = await ownWrite
      assert.equal(ownWriteResult.title, 'lock-own-updated')
      assert.equal((await read(ownLocked.id)).title, 'lock-own-updated')
      assert.ok(Date.now() - started >= 20, 'Own-site writer did not measurably wait')
      log('own-site-advisory-release', { elapsedMs: Date.now() - started })
    } catch (error) {
      if (!holderCommitted) await holder.query('ROLLBACK').catch(() => undefined)
      throw error
    } finally {
      holder.release()
    }
  } finally {
    for (const id of ownedIDs) {
      await payload
        .delete({
          collection: 'tour-products',
          id,
          overrideAccess: true,
          req: await request(user('super-admin', [])),
        })
        .catch(() => undefined)
    }
    assert.equal((await payload.count({ collection: 'tour-products', overrideAccess: true })).totalDocs, 0)
    assert.equal(Object.keys(database.sessions || {}).length, 0)
    await payload.destroy()
    log('teardown', { remainingFixtures: 0, remainingTransactions: 0 })
  }
}

// Payload 3.84.1 destroy clears schema state but leaves its adapter's listener socket open.
run().then(() => {
  log('result', { ok: true, status: 'pass' })
  process.exit(0)
}, (error) => {
  log('result', { ok: false, message: errorMessage(error), status: errorStatus(error) })
  process.exit(1)
})
