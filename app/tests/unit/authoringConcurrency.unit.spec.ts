import { describe, expect, it, vi } from 'vitest'

import { authoringLockKey, lockTourAuthoringOperation } from '@/tours/authoringLock'

// These concurrency fixtures model trusted Local API writes; authorization has its own tests.
const runHook = async (options: any): Promise<any> =>
  lockTourAuthoringOperation({ overrideAccess: true, ...options })
const request = (documents: Record<string, unknown>[] = [{ id: 42, site: 3 }]) => ({
  payload: {
    db: { packageName: '@payloadcms/db-postgres', sessions: { 7: { db: {} } }, execute: vi.fn().mockResolvedValue({}) },
    find: vi.fn().mockResolvedValue({ docs: documents }),
  },
  transactionID: 7,
})

describe('tour authoring concurrency beforeOperation', () => {
  it('keys tenant locks independently', () => {
    expect(authoringLockKey('3')).toBe('tour-authoring:site:3')
    expect(authoringLockKey('4')).not.toBe(authoringLockKey('3'))
  })

  it('locks original and new tenant scopes before Payload reads the merge snapshot', async () => {
    const req = request()
    const args = { id: 42, data: { site: 4 } }
    await runHook({ collection: { slug: 'tour-products' }, operation: 'update', args, req })
    expect(req.payload.db.execute).toHaveBeenCalledTimes(4)
    expect(req.payload.find).toHaveBeenCalledTimes(4)
    expect(req.payload.find.mock.calls[0][0].limit).toBe(0)
  })

  it('fails closed without an active PostgreSQL transaction', async () => {
    const req = { ...request(), transactionID: undefined }
    await expect(runHook({ collection: { slug: 'pages' }, operation: 'update', args: { id: 42 }, req }))
      .rejects.toThrow('active PostgreSQL transaction')
  })

  it('rejects moved scope after waiting instead of using a stale snapshot', async () => {
    const req = request()
    req.payload.find.mockResolvedValueOnce({ docs: [{ id: 42, site: 3 }] })
    req.payload.find.mockResolvedValueOnce({ docs: [{ id: 42, site: 3 }] })
    req.payload.find.mockResolvedValue({ docs: [{ id: 42, site: 4 }] })
    await expect(runHook({ collection: { slug: 'tour-departures' }, operation: 'update', args: { id: 42 }, req }))
      .rejects.toMatchObject({ status: 409 })
  })

  it('locks restored version and current draft/public tenants', async () => {
    const req: any = request()
    req.payload.db.findVersions = vi.fn().mockResolvedValue({ docs: [{ parent: 42, version: { site: 4 } }] })
    await runHook({ collection: { slug: 'pages' }, operation: 'restoreVersion', args: { id: 99 }, req })
    expect(req.payload.db.execute).toHaveBeenCalledTimes(4)
    expect(req.payload.find.mock.calls[0][0].where).toEqual({ id: { equals: '42' } })
  })

  it('does not permit context flags to bypass the lock', async () => {
    const req: any = request()
    req.context = { wingsGoAuthoring: true, seed: true }
    await runHook({ collection: { slug: 'pages' }, operation: 'delete', args: { id: 42 }, req })
    expect(req.payload.db.execute).toHaveBeenCalledTimes(2)
  })

  it('keeps SQLite editing usable and never locks reads', async () => {
    const req = request()
    await runHook({ collection: { slug: 'pages' }, operation: 'read', args: {}, req })
    req.payload.db.packageName = '@payloadcms/db-sqlite'
    await runHook({ collection: { slug: 'pages' }, operation: 'update', args: { id: 42 }, req })
    expect(req.payload.db.execute).not.toHaveBeenCalled()
  })

  it('pins bulk IDs while retaining the original predicate', async () => {
    const req = request()
    const where = { summary: { equals: 'Selected by operator' } }
    const result = await runHook({ collection: { slug: 'tour-products' }, operation: 'update', args: { where }, req })
    expect(result.where).toEqual({ and: [where, { id: { in: ['42'] } }] })
    expect(req.payload.find.mock.calls[2][0].where).toEqual({ id: { in: ['42'] } })
  })

  it('keeps an initially empty bulk selection empty', async () => {
    const req = request([])
    const where = { summary: { equals: 'Nothing selected' } }
    const result = await runHook({ collection: { slug: 'tour-products' }, operation: 'delete', args: { where }, req })
    expect(result.where).toEqual({ and: [where, { id: { in: [] } }] })
  })

  it('rechecks pinned ID scope even when the original mutable predicate no longer matches', async () => {
    const req = request()
    req.payload.find.mockResolvedValueOnce({ docs: [{ id: 42, site: 3 }] })
    req.payload.find.mockResolvedValueOnce({ docs: [{ id: 42, site: 3 }] })
    req.payload.find.mockResolvedValue({ docs: [{ id: 42, site: 4 }] })
    await expect(runHook({ collection: { slug: 'pages' }, operation: 'update',
      args: { where: { title: { equals: 'Before moving' } } }, req })).rejects.toMatchObject({ status: 409 })
  })
})
