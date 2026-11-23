import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ path: vi.fn(), tag: vi.fn(), find: vi.fn() }))
vi.mock('next/cache.js', () => ({ revalidatePath: mocks.path, revalidateTag: mocks.tag }))
vi.mock('@/infrastructure/redis/client', () => ({
  ensureRedisConnected: vi.fn(), getSharedRedisClient: vi.fn(),
}))
vi.mock('@/collections/Tours/hooks/revalidateTourContent', () => ({
  revalidateWingSideDiscovery: vi.fn(),
  revalidateWingSideDiscoveryForTourDependency: vi.fn(),
}))

import { revalidatePage } from '@/collections/Pages/hooks/revalidatePage'
import { revalidateTourCuration } from '@/collections/TourCurations/hooks'

describe('US096 projected page cache dependencies', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.find.mockResolvedValue({ docs: [] })
  })

  it.each(['/', '/tour'])('refreshes the projected public role when CMS source %s changes', async (pathname) => {
    await revalidatePage({ doc: { id: 311, pathname, _status: 'published' },
      req: { context: {}, payload: { logger: { info: vi.fn() } } } } as never)
    const target = pathname === '/' ? '/ve-wingsgo' : '/'
    expect(mocks.path).toHaveBeenCalledWith(target)
    expect(mocks.path).toHaveBeenCalledWith(pathname === '/' ? '/en/ve-wingsgo' : '/en')
    expect(mocks.tag).toHaveBeenCalledWith('pages-sitemap', 'max')
  })

  it('refreshes catalog and preserved dynamic homepage after curation changes', async () => {
    await revalidateTourCuration({ doc: { id: 1, site: 1 },
      req: { context: {}, payload: { find: mocks.find } } } as never)
    for (const pathname of ['/', '/tour', '/ve-wingsgo', '/en/ve-wingsgo']) {
      expect(mocks.path).toHaveBeenCalledWith(pathname)
    }
  })

  it('preserves explicit disabled invalidation', async () => {
    await revalidateTourCuration({ doc: { id: 1, site: 1 },
      req: { context: { disableRevalidate: true }, payload: { find: mocks.find } } } as never)
    expect(mocks.path).not.toHaveBeenCalled()
  })
})
