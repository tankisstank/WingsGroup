import { describe, expect, it, vi } from 'vitest'

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: vi.fn() }))
vi.mock('@/utilities/siteContext', () => ({
  appendSiteWhere: vi.fn(),
  getCurrentSite: vi.fn(),
}))

import { extractTourMedia } from '@/tours/wingsGoSchedule'

const tenantMedia = {
  site: { id: 7, code: 'wingsgo' },
  url: '/api/media/file/fuji-original.jpg',
  alt: 'Fuji tour',
  sizes: {
    'wingsgroup-v3-640-avif': {
      url: '/api/media/file/fuji-640.avif',
      width: 640,
    },
    'wingsgroup-v3-640-webp': {
      filename: 'fuji-640.webp',
      width: 640,
    },
    thumbnail: {
      url: '/media/fuji-thumbnail.jpg',
      width: 300,
    },
  },
}

describe('WingsGo schedule tenant media derivatives', () => {
  it('uses Payload generated sizes without WingsGroup governance', () => {
    expect(extractTourMedia(tenantMedia, 7)).toEqual({
      url: '/media/fuji-original.jpg',
      alt: 'Fuji tour',
      variants: [
        { format: 'avif', width: 640, url: '/media/fuji-640.avif' },
        { format: 'webp', width: 640, url: '/media/fuji-640.webp' },
      ],
    })
  })

  it('rejects derivative-bearing media outside the requested site', () => {
    expect(extractTourMedia({ ...tenantMedia, site: { id: 8, code: 'other' } }, 7)).toBeNull()
    expect(extractTourMedia({ ...tenantMedia, site: undefined }, 7)).toBeNull()
  })

  it('does not fall back to generated sizes while WingsGroup governance is pending', () => {
    const pendingMedia = {
      ...tenantMedia,
      site: { id: 7, code: 'wings-group' },
      governance: {
        managedBy: 'wingsgroup-v3',
        publicationState: 'draft',
      },
    }

    expect(extractTourMedia(pendingMedia, 7)).toEqual({
      url: '/media/fuji-original.jpg',
      alt: 'Fuji tour',
    })
  })

  it('drops malformed derivative URLs and non-positive or non-finite widths', () => {
    const media = {
      ...tenantMedia,
      sizes: {
        ...tenantMedia.sizes,
        'wingsgroup-v3-960-avif': {
          url: 'https:// invalid url',
          width: 960,
        },
        'wingsgroup-v3-1440-avif': {
          url: '/api/media/file/fuji-zero.avif',
          width: 0,
        },
        'wingsgroup-v3-960-webp': {
          url: '/api/media/file/fuji-infinite.webp',
          width: Number.POSITIVE_INFINITY,
        },
      },
    }

    expect(extractTourMedia(media, 7)?.variants).toEqual([
      { format: 'avif', width: 640, url: '/media/fuji-640.avif' },
      { format: 'webp', width: 640, url: '/media/fuji-640.webp' },
    ])
  })
})
