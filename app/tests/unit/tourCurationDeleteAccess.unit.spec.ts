import { deleteByIDOperation, type AccessArgs } from 'payload'
import { describe, expect, it, vi } from 'vitest'

import { TourCurations } from '@/collections/TourCurations'
import type { AppUser } from '@/types/auth'

const superAdmin: AppUser = {
  id: 1,
  role: 'super-admin',
  sites: [],
}

const siteManager: AppUser = {
  id: 2,
  role: 'site-manager',
  sites: [1],
}

const editor: AppUser = {
  id: 3,
  role: 'editor',
  sites: [1],
}

const managerWithoutSites: AppUser = {
  id: 4,
  role: 'site-manager',
  sites: [],
}

const accessArgs = (user?: AppUser, data?: { site: number }): AccessArgs =>
  ({
    data,
    req: {
      user,
    },
  }) as AccessArgs

const deleteAccess = TourCurations.access?.delete

if (!deleteAccess) {
  throw new Error('TourCurations.delete access is not configured.')
}

describe('TourCurations collection delete access', () => {
  it('denies anonymous, editors, and managers without sites', async () => {
    expect(await deleteAccess(accessArgs())).toBe(false)
    expect(await deleteAccess(accessArgs(editor))).toBe(false)
    expect(await deleteAccess(accessArgs(managerWithoutSites))).toBe(false)
  })

  it('limits a manager to assigned sites while allowing super-admin deletion', async () => {
    expect(await deleteAccess(accessArgs(siteManager, { site: 1 }))).toEqual({
      site: {
        in: [1],
      },
    })
    expect(await deleteAccess(accessArgs(siteManager, { site: 2 }))).toEqual({
      site: {
        in: [1],
      },
    })
    expect(await deleteAccess(accessArgs(superAdmin))).toBe(true)
  })

  it('rejects foreign IDs before Payload can invoke privileged beforeDelete guards', async () => {
    const beforeDelete = vi.fn()
    const find = vi.fn().mockResolvedValue({ docs: [] })
    const findByID = vi.fn()
    const req = {
      user: siteManager,
      payload: { config: {}, db: {}, find, findByID },
    }
    await expect(deleteByIDOperation({
      id: 99,
      overrideAccess: false,
      req,
      collection: { config: { ...TourCurations, hooks: { beforeDelete: [beforeDelete] } } },
    } as never)).rejects.toMatchObject({ status: 403 })
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      where: { and: [{ id: { equals: 99 } }, { site: { in: [1] } }] },
    }))
    expect(beforeDelete).not.toHaveBeenCalled()
    expect(findByID).not.toHaveBeenCalled()
  })

  it('allows an assigned ID through early authorization without changing its scope', async () => {
    const find = vi.fn().mockResolvedValue({ docs: [{ id: 42 }] })
    const args = { ...accessArgs(siteManager), id: 42 }
    args.req.payload = { find } as never
    expect(await deleteAccess(args)).toEqual({ site: { in: [1] } })
    expect(find).toHaveBeenCalledTimes(1)
  })
})
