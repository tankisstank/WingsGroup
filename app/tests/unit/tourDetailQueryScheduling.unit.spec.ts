import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  find: vi.fn(),
  siteID: 3,
}))

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: vi.fn(async () => ({ find: mocks.find })) }))
vi.mock('@/utilities/siteContext', () => ({
  appendSiteWhere: vi.fn(async (where?: Record<string, unknown>) => ({
    and: [{ site: { equals: mocks.siteID } }, where],
  })),
  getCurrentSite: vi.fn(async () => ({ code: 'wing-side', id: mocks.siteID })),
}))

import { getResolvedTourDetailBySlug } from '@/tours/queries'

type FindArgs = {
  collection: string
  draft: boolean
  fallbackLocale?: boolean | string
  locale?: string
  overrideAccess: boolean
  where?: Record<string, any>
}

type Deferred<T> = {
  promise: Promise<T>
  reject: (reason?: unknown) => void
  resolve: (value: T | PromiseLike<T>) => void
}

const deferred = <T>(): Deferred<T> => {
  let reject!: (reason?: unknown) => void
  let resolve!: (value: T | PromiseLike<T>) => void
  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve
    reject = promiseReject
  })

  return { promise, reject, resolve }
}

const drainMicrotasks = async () => {
  for (let index = 0; index < 20; index += 1) {
    await Promise.resolve()
  }
}

const product = {
  id: 498,
  relatedTours: [],
  site: 3,
  slug: 'scheduled-tour',
  summary: 'Base summary',
  title: 'Scheduled tour',
  wrapperPage: 909,
}

const siteFromWhere = (where?: FindArgs['where']) => where?.and?.[0]?.site?.equals

const expectScopedCalls = (
  expected: { draft: boolean; fallbackLocale: boolean | string; locale: string },
) => {
  const calls = mocks.find.mock.calls as unknown as Array<[FindArgs]>

  expect(calls.length).toBeGreaterThan(0)
  for (const [args] of calls) {
    expect(args.draft).toBe(expected.draft)
    expect(args.fallbackLocale).toBe(expected.fallbackLocale)
    expect(args.locale).toBe(expected.locale)
    expect(args.overrideAccess).toBe(expected.draft)
    expect(siteFromWhere(args.where)).toBe(mocks.siteID)
  }
}

describe('resolved tour detail query scheduling', () => {
  beforeEach(() => {
    mocks.find.mockReset()
    mocks.siteID = 3
  })

  it('starts departures and variants before either deferred child query completes', async () => {
    const departures = deferred<{ docs: Array<Record<string, unknown>> }>()
    const variants = deferred<{ docs: Array<Record<string, unknown>> }>()
    let departuresStarted = false
    let variantsStarted = false

    mocks.find.mockImplementation(async (args: FindArgs) => {
      if (args.collection === 'tour-products') {
        const isProductLookup = Boolean(args.where?.and?.[1]?.slug)
        return { docs: isProductLookup ? [product] : [] }
      }
      if (args.collection === 'tour-departures') {
        departuresStarted = true
        return departures.promise
      }
      if (args.collection === 'departure-variants') {
        variantsStarted = true
        return variants.promise
      }
      return { docs: [] }
    })

    const detail = getResolvedTourDetailBySlug({
      draft: true,
      fallbackLocale: 'vi',
      locale: 'en',
      slug: product.slug,
    })

    try {
      await drainMicrotasks()
      expect(departuresStarted).toBe(true)
      expect(variantsStarted).toBe(true)
    } finally {
      departures.resolve({ docs: [] })
      variants.resolve({ docs: [] })
    }

    await expect(detail).resolves.toMatchObject({ tour: { id: product.id } })
    expectScopedCalls({ draft: true, fallbackLocale: 'vi', locale: 'en' })
  })

  it('does not query departures or variants when the scoped product is missing', async () => {
    mocks.find.mockResolvedValue({ docs: [] })

    await expect(
      getResolvedTourDetailBySlug({
        draft: false,
        fallbackLocale: false,
        locale: 'en',
        slug: 'missing-tour',
      }),
    ).resolves.toBeNull()

    const calls = mocks.find.mock.calls as unknown as Array<[FindArgs]>
    expect(calls).toHaveLength(1)
    expect(calls[0][0].collection).toBe('tour-products')
    expectScopedCalls({ draft: false, fallbackLocale: false, locale: 'en' })
  })

  it('waits for the active variant before related lookup and keeps its override', async () => {
    const variants = deferred<{ docs: Array<Record<string, unknown>> }>()
    const related = deferred<{ docs: Array<Record<string, unknown>> }>()
    let relatedStarted = false

    mocks.find.mockImplementation(async (args: FindArgs) => {
      if (args.collection === 'tour-products') {
        if (args.where?.and?.[1]?.slug) {
          return { docs: [product] }
        }
        relatedStarted = true
        return related.promise
      }
      if (args.collection === 'tour-departures') {
        return { docs: [] }
      }
      if (args.collection === 'departure-variants') {
        return variants.promise
      }
      return { docs: [] }
    })

    const detail = getResolvedTourDetailBySlug({
      draft: false,
      fallbackLocale: false,
      locale: 'en',
      slug: product.slug,
    })

    await drainMicrotasks()
    expect(relatedStarted).toBe(false)

    variants.resolve({
      docs: [
        {
          displayPriority: 0,
          id: 701,
          label: 'Featured variant',
          status: 'active',
          summaryOverride: 'Variant summary',
        },
      ],
    })
    await drainMicrotasks()
    expect(relatedStarted).toBe(true)

    related.resolve({ docs: [] })
    const result = await detail

    expect(result?.tour).toMatchObject({
      summary: 'Variant summary',
      variantLabel: 'Featured variant',
      variantMeta: { id: 701, status: 'active' },
    })
    expectScopedCalls({ draft: false, fallbackLocale: false, locale: 'en' })
  })

  it('propagates a child query error', async () => {
    const failure = new Error('departure query failed')
    mocks.find.mockImplementation(async (args: FindArgs) => {
      if (args.collection === 'tour-products') {
        return { docs: args.where?.and?.[1]?.slug ? [product] : [] }
      }
      if (args.collection === 'tour-departures') {
        throw failure
      }
      return { docs: [] }
    })

    await expect(
      getResolvedTourDetailBySlug({
        draft: false,
        fallbackLocale: false,
        locale: 'en',
        slug: product.slug,
      }),
    ).rejects.toBe(failure)
  })
})
