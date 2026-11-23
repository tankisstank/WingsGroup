import { describe, expect, it, vi } from 'vitest'

import { contentCreateAccess } from '@/access/roles'
import { siteManagerScopedAccess, siteScopedAccess } from '@/access/siteScope'
import { lockTourAuthoringOperation } from '@/tours/authoringLock'

type Document = {
  id: number | string
  site?: number | string | { id: number | string }
  [key: string]: unknown
}

type User = {
  id: number | string
  role?: string
  sites?: Array<number | string | { id: number | string }>
}

type RequestOptions = {
  documents?: Document[]
  documentsForRead?: (draft: boolean, read: number) => Document[]
  findVersions?: (query: { where: unknown }) => Promise<{ docs: Document[] }>
  user?: User | null
  context?: Record<string, unknown>
  events?: string[]
}

const editor: User = { id: 7, role: 'editor', sites: [1] }

const valueID = (value: unknown): string | number | undefined => {
  if (typeof value === 'string' || typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value) return value.id as string | number
  return undefined
}

const matchesWhere = (document: Document, candidate: unknown): boolean => {
  if (!candidate || typeof candidate !== 'object') return true

  const where = candidate as Record<string, any>
  if (
    Array.isArray(where.and) &&
    !where.and.every((part: unknown) => matchesWhere(document, part))
  ) {
    return false
  }
  if (Array.isArray(where.or) && !where.or.some((part: unknown) => matchesWhere(document, part))) {
    return false
  }

  const idClause = where.id as Record<string, any> | undefined
  if (idClause?.equals !== undefined && String(document.id) !== String(idClause.equals))
    return false
  if (
    Array.isArray(idClause?.in) &&
    !idClause.in.some((id: unknown) => String(document.id) === String(id))
  ) {
    return false
  }

  const siteClause = where.site as Record<string, any> | undefined
  const documentSite = valueID(document.site)
  if (siteClause?.equals !== undefined && String(documentSite) !== String(siteClause.equals))
    return false
  if (
    Array.isArray(siteClause?.in) &&
    !siteClause.in.some((site: unknown) => String(documentSite) === String(site))
  ) {
    return false
  }

  return true
}

const request = (options: RequestOptions = {}) => {
  const documents = options.documents ?? [{ id: 42, site: 1 }]
  const events = options.events ?? []
  const user = options.user === null ? undefined : (options.user ?? editor)
  let read = 0
  const find = vi.fn(async ({ where, draft }: { where: unknown; draft: boolean }) => {
    events.push('find')
    const snapshot = options.documentsForRead?.(draft, ++read) ?? documents
    return { docs: snapshot.filter((document) => matchesWhere(document, where)) }
  })
  const execute = vi.fn(async () => {
    events.push('lock')
    return {}
  })
  const findVersions = vi.fn(async (query: { where: unknown }) => {
    if (options.findVersions) return options.findVersions(query)
    return { docs: [] }
  })

  return {
    execute,
    find,
    findVersions,
    events,
    req: {
      context: options.context,
      payload: {
        db: {
          execute,
          findVersions,
          packageName: '@payloadcms/db-postgres',
          sessions: { 7: { db: {} } },
        },
        find,
      },
      transactionID: 7,
      user,
    } as any,
  }
}

const collection = (access: Record<string, (...args: any[]) => unknown>) => ({
  access: {
    create: access.create ?? vi.fn(() => true),
    delete: access.delete ?? vi.fn(() => true),
    update: access.update ?? vi.fn(() => true),
  },
  slug: 'tour-products',
})

const runHook = (options: any) => lockTourAuthoringOperation(options)

const expectScopedDiscovery = (find: ReturnType<typeof vi.fn>, scope: unknown) => {
  expect(find.mock.calls.length).toBeGreaterThan(0)
  for (const [query] of find.mock.calls) {
    expect(query.where).toEqual(expect.objectContaining({ and: expect.arrayContaining([scope]) }))
  }
}

describe('tour authoring authorization beforeOperation', () => {
  it('denies anonymous document updates before any privileged read or lock', async () => {
    const fixture = request({ user: null })
    const update = siteScopedAccess()

    await expect(
      runHook({
        args: { id: 42 },
        collection: collection({ update }),
        operation: 'update',
        req: fixture.req,
      }),
    ).rejects.toMatchObject({ status: 403 })

    expect(fixture.find).not.toHaveBeenCalled()
    expect(fixture.execute).not.toHaveBeenCalled()
  })

  it('does not discover or lock a cross-site document ID', async () => {
    const fixture = request({ documents: [{ id: 42, site: 2 }] })
    const scope = { site: { in: [1] } }

    await expect(
      runHook({
        args: { id: 42 },
        collection: collection({ update: siteScopedAccess() }),
        operation: 'update',
        req: fixture.req,
      }),
    ).rejects.toMatchObject({ status: 403 })

    expect(fixture.find).toHaveBeenCalledTimes(2)
    expectScopedDiscovery(fixture.find, scope)
    expect(fixture.execute).not.toHaveBeenCalled()
  })

  it('runs access before finding and locks an own-site update', async () => {
    const events: string[] = []
    const fixture = request({ events })
    const update = vi.fn((args: any) => {
      events.push('access')
      return siteScopedAccess()(args)
    })
    const scope = { site: { in: [1] } }

    await runHook({
      args: { id: 42 },
      collection: collection({ update }),
      operation: 'update',
      req: fixture.req,
    })

    expect(update).toHaveBeenCalledTimes(1)
    expect(events[0]).toBe('access')
    expect(fixture.find).toHaveBeenCalledTimes(4)
    expectScopedDiscovery(fixture.find, scope)
    expect(fixture.execute).toHaveBeenCalledTimes(2)
  })

  it('pins only assigned records when a bulk selection spans sites', async () => {
    const fixture = request({
      documents: [
        { id: 1, site: 1 },
        { id: 2, site: 2 },
      ],
    })
    const where = { title: { equals: 'selected' } }
    const result = await runHook({
      args: { where },
      collection: collection({ update: siteScopedAccess() }),
      operation: 'update',
      req: fixture.req,
    })

    expect(result).toMatchObject({ where: { and: [where, { id: { in: ['1'] } }] } })
    expect(fixture.find).toHaveBeenCalledTimes(6)
    expectScopedDiscovery(fixture.find, { site: { in: [1] } })
    expect(fixture.execute).toHaveBeenCalledTimes(2)
  })

  it('rejects a foreign draft behind an assigned published document before locking', async () => {
    const fixture = request({
      documentsForRead: (draft) => [{ id: 42, site: draft ? 2 : 1 }],
    })
    await expect(runHook({ args: { id: 42 }, collection: collection({ update: siteScopedAccess() }),
      operation: 'update', req: fixture.req })).rejects.toMatchObject({ status: 403 })
    expect(fixture.execute).not.toHaveBeenCalled()
  })

  it('rejects a draft moving out of scope while its published document stays assigned', async () => {
    const fixture = request({
      documentsForRead: (draft, read) => [{ id: 42, site: draft && read > 2 ? 2 : 1 }],
    })
    await expect(runHook({ args: { id: 42 }, collection: collection({ update: siteScopedAccess() }),
      operation: 'update', req: fixture.req })).rejects.toMatchObject({ status: 409 })
    expect(fixture.execute).toHaveBeenCalledTimes(2)
  })

  it('denies create and delete roles before any read or lock', async () => {
    const createFixture = request({ user: { id: 7, sites: [1] } })
    await expect(
      runHook({
        args: { data: { site: 1 } },
        collection: collection({ create: contentCreateAccess }),
        operation: 'create',
        req: createFixture.req,
      }),
    ).rejects.toMatchObject({ status: 403 })

    const deleteFixture = request()
    await expect(
      runHook({
        args: { id: 42 },
        collection: collection({ delete: siteManagerScopedAccess() }),
        operation: 'delete',
        req: deleteFixture.req,
      }),
    ).rejects.toMatchObject({ status: 403 })

    expect(createFixture.find).not.toHaveBeenCalled()
    expect(createFixture.execute).not.toHaveBeenCalled()
    expect(deleteFixture.find).not.toHaveBeenCalled()
    expect(deleteFixture.execute).not.toHaveBeenCalled()
  })

  it('denies duplicating a foreign document even when create access returns true', async () => {
    const fixture = request({ documents: [{ id: 99, site: 2 }] })
    await expect(runHook({
      args: { duplicateFromID: 99, data: { site: 1 } },
      collection: collection({ create: contentCreateAccess }),
      operation: 'create',
      req: fixture.req,
    })).rejects.toMatchObject({ status: 403 })

    expectScopedDiscovery(fixture.find, { site: { in: ['1'] } })
    expect(fixture.execute).not.toHaveBeenCalled()
  })

  it('rejects a requested cross-site target before reading the existing record', async () => {
    const fixture = request()
    const update = vi.fn(() => ({ site: { in: [1] } }))

    await expect(
      runHook({
        args: { data: { site: 2 }, id: 42 },
        collection: collection({ update }),
        operation: 'update',
        req: fixture.req,
      }),
    ).rejects.toMatchObject({ status: 403 })

    expect(update).toHaveBeenCalledTimes(1)
    expect(fixture.find).not.toHaveBeenCalled()
    expect(fixture.execute).not.toHaveBeenCalled()
  })

  it('filters cross-site restore versions and denies before document discovery or lock', async () => {
    const fixture = request({
      findVersions: async ({ where }) => {
        expect(where).toEqual({
          and: [{ id: { equals: 99 } }, { 'version.site': { in: ['1'] } }],
        })
        return { docs: [] }
      },
    })

    await expect(
      runHook({
        args: { id: 99 },
        collection: collection({ update: siteScopedAccess() }),
        operation: 'restoreVersion',
        req: fixture.req,
      }),
    ).rejects.toMatchObject({ status: 403 })

    expect(fixture.findVersions).toHaveBeenCalledTimes(1)
    expect(fixture.find).not.toHaveBeenCalled()
    expect(fixture.execute).not.toHaveBeenCalled()
  })

  it('keeps trusted override access usable without a user and still locks the site', async () => {
    const fixture = request({ user: null })
    const update = vi.fn(() => false)

    await runHook({
      args: { id: 42 },
      collection: collection({ update }),
      operation: 'update',
      overrideAccess: true,
      req: fixture.req,
    })

    expect(update).not.toHaveBeenCalled()
    expect(fixture.find).toHaveBeenCalledTimes(4)
    expect(fixture.execute).toHaveBeenCalledTimes(2)
  })

  it('does not let authoring context flags bypass collection access', async () => {
    const fixture = request({ context: { seed: true, wingsGoAuthoring: true } })
    const update = vi.fn(() => false)

    await expect(
      runHook({
        args: { id: 42 },
        collection: collection({ update }),
        operation: 'update',
        req: fixture.req,
      }),
    ).rejects.toMatchObject({ status: 403 })

    expect(update).toHaveBeenCalledTimes(1)
    expect(fixture.find).not.toHaveBeenCalled()
    expect(fixture.execute).not.toHaveBeenCalled()
  })
})
