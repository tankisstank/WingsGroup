import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ find: vi.fn(), siteID: 2 }))

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: vi.fn(async () => ({ find: mocks.find })) }))
vi.mock('@/utilities/siteContext', () => ({
  appendSiteWhere: async (where: unknown) => ({ and: [{ site: { equals: mocks.siteID } }, where] }),
  getCurrentSite: async () => ({ id: mocks.siteID, code: 'wings-go' }),
}))

import { getResolvedTourDetailBySlug, selectRelatedTourCards } from '@/tours/queries'

type FindOptions = {
  collection: string
  depth: number
  draft: boolean
  fallbackLocale: boolean | string
  limit: number
  locale: string
  overrideAccess: boolean
  pagination: boolean
  select?: Record<string, boolean>
  where: { and: Array<Record<string, any>> }
}

const source = {
  id: 10,
  site: 2,
  slug: 'source',
  title: 'Source tour',
  wrapperPage: 110,
  destinationTags: ['hanoi'],
  market: 'vietnam',
  travelStyles: ['culture'],
  durationDays: 5,
  relatedTours: [] as Array<Record<string, unknown>>,
}

const media = {
  id: 50,
  site: { id: 2, code: 'wings-go' },
  alt: 'Existing image',
  url: '/media/original.jpg',
  width: 1600,
  height: 900,
  sizes: { card: { url: '/media/card.webp', width: 640, height: 360 } },
}

// The best match is beyond the first three database rows.
const candidates = Array.from({ length: 8 }, (_, index) => ({
  _status: 'published',
  id: index + 20,
  site: 2,
  slug: `candidate-${index}`,
  title: `Candidate ${index}`,
  summary: 'A quiet journey. Meet your local planner.',
  durationDays: index === 7 ? 5 : 8,
  durationNights: 4,
  destinationTags: index === 7 ? ['hanoi'] : ['hue'],
  market: 'vietnam',
  marketCard: { label: 'Existing card', media },
  travelStyles: ['culture'],
  editorialBadges: [{ kind: 'hot', label: 'Tour hot' }],
  heroMedia: media,
  wrapperPage: { id: 120 + index, layout: [{ content: 'Large unused wrapper body' }] },
  itineraryDays: [{ title: 'Unused itinerary' }],
}))

const project = (document: Record<string, unknown>, select?: Record<string, boolean>) =>
  select
    ? Object.fromEntries(Object.entries(document).filter(([field]) => select[field]))
    : document

describe('related tour fallback projection contract', () => {
  beforeEach(() => {
    mocks.find.mockReset()
    mocks.siteID = 2
    mocks.find.mockImplementation(async (options: FindOptions) => {
      if (options.collection !== 'tour-products') return { docs: [] }
      if (options.where.and[1].slug) return { docs: [source] }
      return { docs: candidates.map((candidate) => project(candidate, options.select)) }
    })
  })

  it.each([
    { draft: false, fallbackLocale: false as const, locale: 'en' as const, siteID: 2 },
    { draft: true, fallbackLocale: 'vi' as const, locale: 'vi' as const, siteID: 3 },
  ])('preserves ranked cards, media, and query boundaries for $locale draft=$draft', async (request) => {
    mocks.siteID = request.siteID
    const result = await getResolvedTourDetailBySlug({ ...request, slug: source.slug })
    const expected = selectRelatedTourCards({ candidates, configured: [], source, locale: request.locale })

    expect(result?.tour.relatedTours).toEqual(expected)
    expect(result?.tour.relatedTours[0].id).toBe(27)
    expect(result?.tour.relatedTours[0].heroMedia).toEqual(media)
    const related = mocks.find.mock.calls.map(([options]) => options as FindOptions)
      .find((options) => options.collection === 'tour-products' && !options.where.and[1].slug)!
    expect(related).toMatchObject({
      depth: 2,
      draft: request.draft,
      fallbackLocale: request.fallbackLocale,
      locale: request.locale,
      overrideAccess: request.draft,
      limit: 100,
      pagination: false,
      where: {
        and: [
          { site: { equals: request.siteID } },
          { and: [{ id: { not_equals: source.id } }, { wrapperPage: { exists: true } }] },
        ],
      },
    })
    expect(related.select).toBeDefined()
    expect(related.select?.itineraryDays).toBeUndefined()
    expect(related.select?.wrapperPage).toBeUndefined()
    expect(related.select?.heroMedia).toBe(true)
  })

  it('keeps configured relations and skips the fallback query', async () => {
    const configured = [{ id: 92, title: 'Editorial first' }, { id: 91, title: 'Editorial second' }]
    mocks.find.mockImplementation(async (options: FindOptions) => ({
      docs: options.collection === 'tour-products' ? [{ ...source, relatedTours: configured }] : [],
    }))
    const result = await getResolvedTourDetailBySlug({ draft: false, locale: 'vi', slug: source.slug })
    expect(result?.tour.relatedTours).toEqual(configured)
    expect(mocks.find.mock.calls.filter(([options]) => options.collection === 'tour-products')).toHaveLength(1)
  })

  it('preserves failure instead of returning misleading empty related cards', async () => {
    const failure = new Error('Related query timed out')
    mocks.find.mockImplementation(async (options: FindOptions) => {
      if (options.collection !== 'tour-products') return { docs: [] }
      if (options.where.and[1].slug) return { docs: [source] }
      throw failure
    })
    await expect(getResolvedTourDetailBySlug({ draft: false, locale: 'vi', slug: source.slug })).rejects.toBe(failure)
  })
})
