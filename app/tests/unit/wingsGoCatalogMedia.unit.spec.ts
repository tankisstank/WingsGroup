import { describe, expect, it, vi } from 'vitest'

import type { Media } from '@/payload-types'
import { buildWingsGoCatalogCard, queryWingsGoTourCatalog } from '@/tours/wingsGoCatalog'

const media: Media = {
  id: 12,
  site: 7,
  alt: 'Real CMS photo',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-02-01T00:00:00.000Z',
  filename: 'tour.png',
  url: '/api/media/file/tour.png',
  width: 1600,
  height: 1000,
  sizes: {
    thumbnail: { url: '/media/unused-thumbnail.jpg', width: 300 },
    'wingsgroup-v3-640-avif': { url: '/api/media/file/tour-640.avif', width: 503, filesize: 12000 },
    'wingsgroup-v3-640-webp': { filename: 'tour-640.webp', width: 503 },
  },
}

const build = (heroMedia: unknown, gallery: unknown = []) => buildWingsGoCatalogCard({
  now: new Date('2026-01-01T00:00:00.000Z'),
  locale: 'vi',
  product: { id: 1, site: 7, slug: 'cms-photo', title: 'CMS tour', _status: 'published',
    wrapperPage: 9, durationDays: 1, heroMedia, gallery },
  wrapper: { id: 9, site: 7, pathname: '/tour/cms-photo', _status: 'published', title: 'CMS tour' },
  departures: [{ id: 11, site: 7, tourProduct: 1, _status: 'published',
    departureDate: '2026-10-01T00:00:00.000Z', commerceVerified: true, availabilityStatus: 'open',
    currency: 'VND', priceFrom: 12000000 }],
})!

const queryMarket = async (images: unknown[]) => {
  const products = images.map((heroMedia, index) => ({
    id: index + 1,
    site: 7,
    slug: `cms-photo-${index}`,
    title: `CMS tour ${index}`,
    _status: 'published',
    wrapperPage: index + 9,
    market: 'korea',
    heroMedia,
  }))
  const payload = {
    find: vi.fn(async ({ collection }: { collection: string }) => {
      if (collection === 'pages') {
        return {
          docs: products.map((product) => ({
            id: product.wrapperPage,
            site: 7,
            pathname: `/tour/${product.slug}`,
            _status: 'published',
          })),
        }
      }
      if (collection === 'tour-products') return { docs: products }
      if (collection === 'tour-departures') {
        return {
          docs: products.map((product) => ({
            id: product.id + 10,
            site: 7,
            tourProduct: product.id,
            _status: 'published',
            departureDate: '2026-10-01T00:00:00.000Z',
          })),
        }
      }
      return { docs: [] }
    }),
  }
  return queryWingsGoTourCatalog({
    payload: payload as never,
    site: { id: 7, code: 'wings-go' },
    now: new Date('2026-01-01T00:00:00.000Z'),
    page: { id: 99, site: 7, pathname: '/tour', wingsGoTourCatalog: { enabled: true } },
  })
}

describe('WingsGo catalog media DTO', () => {
  it('retains actual responsive metadata without unrelated resource payload', () => {
    const source = { ...media, unrelatedPrivateMetadata: 'must not enter RSC' }
    const image = build(source).image!
    expect(image.alt).toBe('Real CMS photo')
    expect(image.url).toBe('/media/tour.png')
    expect(image.resource).toMatchObject({ id: media.id, site: media.site, createdAt: media.createdAt,
      updatedAt: media.updatedAt, url: media.url, width: media.width, height: media.height })
    expect(image.resource?.sizes).toEqual({
      'wingsgroup-v3-640-avif': { url: '/api/media/file/tour-640.avif', filename: undefined, width: 503 },
      'wingsgroup-v3-640-webp': { url: undefined, filename: 'tour-640.webp', width: 503 },
    })
    expect(image.resource).not.toHaveProperty('unrelatedPrivateMetadata')
    expect(image.resource?.sizes).not.toHaveProperty('thumbnail')
    expect(image.resource?.sizes?.['wingsgroup-v3-640-avif']).not.toHaveProperty('filesize')
    expect(source.sizes?.thumbnail).toBeDefined()
  })

  it.each([1, 3])('carries only the selected sanitized resource for %i market candidates', async (count) => {
    const images = Array.from({ length: count }, (_, index) => ({
      ...media,
      id: media.id + index,
      url: `/api/media/file/tour-${index}.png`,
      unrelatedPrivateMetadata: 'must not enter market summary',
    }))
    const result = await queryMarket(images)
    const image = result.markets[0].image!
    const selected = result.featured.find((card) => card.image?.url === image.url)!
    expect(image).toBe(selected.image)
    expect(image.resource).toBeDefined()
    expect(image.resource).not.toHaveProperty('unrelatedPrivateMetadata')
    expect(image.resource?.sizes).not.toHaveProperty('thumbnail')
    expect(image.resource?.sizes?.['wingsgroup-v3-640-avif']).toEqual({
      url: '/api/media/file/tour-640.avif',
      filename: undefined,
      width: 503,
    })
    expect(image.resource?.sizes?.['wingsgroup-v3-640-webp']).toEqual({
      url: undefined,
      filename: 'tour-640.webp',
      width: 503,
    })
    if (count > 1) expect(selected.id).not.toBe(result.featured[0].id)
    expect((await queryMarket(images)).markets[0].image).toEqual(image)
  })

  it('preserves missing derivatives and legacy URL-only market images without invention', async () => {
    const withoutDerivatives = await queryMarket([{ ...media, sizes: undefined }])
    expect(withoutDerivatives.markets[0].image?.resource?.sizes).toEqual({})
    const legacy = await queryMarket([{ site: 7, alt: 'Legacy', url: '/media/legacy.jpg' }])
    expect(legacy.markets[0].image).toEqual({ alt: 'Legacy', url: '/media/legacy.jpg' })
  })

  it.each([
    { ...media, site: 8 },
    { ...media, governance: { managedBy: 'wingsgroup-v3', publicationState: 'pending' } },
    { ...media, governance: { managedBy: 'wingsgroup-v3', publicationState: 'published' } },
  ])('excludes foreign or unapproved media from market resource and URL', async (source) => {
    const result = await queryMarket([source])
    expect(result.markets[0].image).toBeNull()
    const withSafeCandidate = await queryMarket([source, media])
    expect(withSafeCandidate.markets[0].image?.resource?.id).toBe(media.id)
    expect(withSafeCandidate.markets[0].image?.resource?.site).toBe(7)
  })

  it('never invents resource identity or dimension metadata for legacy URL-only cards', () => {
    expect(build({ site: 7, alt: 'Legacy', url: '/media/legacy.jpg' }).image)
      .toEqual({ alt: 'Legacy', url: '/media/legacy.jpg' })
    expect(build(12).image).toBeNull()
    const withoutWidth = build({ ...media, width: undefined,
      sizes: { 'wingsgroup-v3-640-avif': { url: '/media/no-width.avif' } } }).image!
    expect(withoutWidth.resource?.width).toBeUndefined()
    expect(withoutWidth.resource?.sizes?.['wingsgroup-v3-640-avif']?.width).toBeUndefined()
  })

  it('excludes foreign media before projecting metadata and keeps same-site gallery fallback', () => {
    expect(build({ ...media, site: 8 }).image).toBeNull()
    expect(build({ ...media, site: 8 }, [media]).image?.resource?.id).toBe(media.id)
    expect(build({ ...media, alt: null }).image?.alt).toBe('CMS tour')
    expect(build({ ...media, alt: null }).image?.resource?.alt).toBeNull()
  })

  it('rejects governed pending and invalid publication before either resource or URL fallback', () => {
    const governance = { managedBy: 'wingsgroup-v3', publicationState: 'pending' }
    expect(build({ ...media, governance }).image).toBeNull()
    expect(build({ site: 7, url: '/media/legacy.jpg', governance }).image).toBeNull()
    expect(build({ ...media, governance: { ...governance, publicationState: 'published' } }).image)
      .toBeNull()
    expect(build({ ...media, governance }, [media]).image?.resource?.id).toBe(media.id)
  })

  it('retains valid published governance without inventing approval or derivative evidence', async () => {
    const sha256 = 'a'.repeat(64)
    const governance: NonNullable<Media['governance']> = {
      managedBy: 'wingsgroup-v3', publicationState: 'published', rightsState: 'approved',
      rightsEvidence: 'Original rights ledger', sourceIdentity: `attachment:${sha256}`, sourceAttachmentId: 'attachment',
      sourceArchiveSha256: sha256, sourceFileSha256: sha256, provenanceReference: 'source-ledger',
      derivativeState: 'verified', responsiveDerivatives: [
        { format: 'webp', width: 500, height: 300, url: 'https://wingsgroup.vn/media/real.webp', sha256 },
        { format: 'avif', width: 500, height: 300, url: 'https://wingsgroup.vn/media/real.avif', sha256 },
      ],
    }
    const source = { ...media, site: { id: 7, code: 'wings-group' }, governance }
    const resource = build(source).image!.resource!
    expect(resource.governance).toMatchObject({ ...governance,
      responsiveDerivatives: governance.responsiveDerivatives?.map(({ height: _height, ...entry }) => entry),
    })
    expect(resource.governance?.responsiveDerivatives?.[0]).not.toHaveProperty('height')
    expect(resource.governance?.publicationState).toBe('published')
    expect(resource.governance?.rightsState).toBe('approved')
    expect(build({ ...source, site: { id: 8, code: 'wings-group' } }).image).toBeNull()
    const result = await queryMarket([source])
    expect(result.markets[0].image?.resource).toEqual(resource)
  })

  it('drops malformed derivative entries and never derives metadata from their names', () => {
    const image = build({ ...media, sizes: {
      'wingsgroup-v3-640-avif': null,
      'wingsgroup-v3-960-avif': 'bad entry',
      'wingsgroup-v3-1440-avif': [],
      'wingsgroup-v3-640-webp': { url: 123, filename: false, width: '640' },
    } }).image!
    expect(image.resource?.sizes).toEqual({
      'wingsgroup-v3-640-webp': { url: undefined, filename: undefined, width: undefined },
    })
  })
})
