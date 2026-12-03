import { cleanup, render } from '@testing-library/react'
import NextImage, { type ImageProps } from 'next/image'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Media } from '@/payload-types'
import type { WingsGoCatalogCard } from '@/tours/wingsGoCatalog'
import { buildWingsGoCatalogCard } from '@/tours/wingsGoCatalog'
import { WingsGoTourCard } from '@/tours/WingsGoTourCard'
import { WingsGoHeroFeatureTile, WingsGoHeroSideTile, WingsGoHeroTourRow } from '@/heros/WingsGoCommerceHero'

vi.mock('next/image', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next/image')>()
  return {
    ...actual,
    default: vi.fn((props: ImageProps) => <actual.default {...props} />),
  }
})

vi.mock('@/components/SiteLink', () => ({
  SiteLink: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props}>{children}</a>,
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const resource: Media = {
  id: 12,
  site: 7,
  alt: 'Real CMS photo',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-02-01T00:00:00.000Z',
  url: '/media/tour.png',
  filename: 'tour.png',
  width: 1600,
  height: 1000,
  sizes: {
    'wingsgroup-v3-640-avif': { url: '/media/tour-640.avif', width: 503 },
    'wingsgroup-v3-960-avif': { url: '/media/duplicate-width.avif', width: 503 },
    'wingsgroup-v3-1440-avif': { url: '/media/missing-width.avif' },
    'wingsgroup-v3-640-webp': { filename: 'tour-640.webp', width: 503 },
  },
}
const card: WingsGoCatalogCard = {
  id: 1, slug: 'cms-tour', href: '/tour/cms-tour', title: 'CMS tour', summary: 'Real media metadata',
  market: 'korea', duration: { days: 1, nights: 0 },
  image: { alt: 'Real CMS photo', url: '/media/tour.png', resource },
  nextDeparture: { date: '2027-01-01T00:00:00.000Z', airline: null, departureCity: null },
  price: { kind: 'contact', label: 'Liên hệ' },
}

describe('WingsGo cards use real ImageMedia and NextImage responsive delivery', () => {
  it.each(['grid', 'wide'] as const)('renders actual-width sources and lazy fill for %s cards', (layout) => {
    const { container } = render(<WingsGoTourCard card={card} layout={layout} />)
    const sources = container.querySelectorAll('picture source')
    expect(sources).toHaveLength(2)
    const avif = container.querySelector('source[type="image/avif"]')!
    expect(avif.getAttribute('srcset')).toMatch(/tour-640\.avif\?[^ ]+ 503w$/)
    expect(avif.getAttribute('srcset')).not.toMatch(/640w|1440w|duplicate-width|missing-width/)
    expect(avif.getAttribute('sizes')).toContain(layout === 'wide' ? '40vw' : '50vw')
    expect(container.querySelector('source[type="image/webp"]')?.getAttribute('srcset'))
      .toMatch(/\/media\/tour-640\.webp\?[^ ]+ 503w$/)
    const image = container.querySelector('img')!
    expect(image.getAttribute('data-nimg')).toBe('fill')
    expect(image.getAttribute('loading')).toBe('lazy')
    expect(image.getAttribute('src')).toContain('/media/tour.png?')
    expect(image.getAttribute('src')).not.toContain('/_next/image')
    expect(image.getAttribute('alt')).toBe('Real CMS photo')
    expect(container.querySelector('picture')?.className).toContain('h-full')
    expect(container.querySelector('link[rel="preload"]')).toBeNull()
    expect(image.getAttribute('fetchpriority')).not.toBe('high')
    expect(vi.mocked(NextImage).mock.calls).toHaveLength(1)
    expect(vi.mocked(NextImage).mock.calls[0][0]).toMatchObject({
      placeholder: 'empty',
      blurDataURL: undefined,
    })
    expect(image.style.backgroundImage).toBe('')
  })

  it('supplies mini, feature, side and single-mosaic slot widths without original preloads', () => {
    const { container } = render(<>
      <WingsGoHeroTourRow tour={card} />
      <WingsGoHeroFeatureTile card={card} />
      <WingsGoHeroSideTile card={card} />
      <WingsGoHeroFeatureTile card={card} className="wingsgo-hero-mosaic__tile--single" />
    </>)
    const pictures = container.querySelectorAll('picture')
    expect(pictures).toHaveLength(4)
    const sizes = [...pictures].map((picture) => picture.querySelector('source')?.getAttribute('sizes'))
    expect(sizes[0]).toBe('(min-width: 768px) 72px, 64px')
    expect(sizes[1]).toContain('35vw')
    expect(sizes[2]).toContain('24vw')
    expect(sizes[3]).toContain('58vw')
    expect(vi.mocked(NextImage).mock.calls).toHaveLength(4)
    for (const [index, image] of [...container.querySelectorAll('img')].entries()) {
      const isMain = index === 1 || index === 3
      expect(image.getAttribute('loading')).toBe(isMain ? 'eager' : 'lazy')
      expect(image.getAttribute('data-nimg')).toBe('fill')
      expect(image.getAttribute('fetchpriority')).toBe(isMain ? 'high' : null)
      expect(vi.mocked(NextImage).mock.calls[index][0]).toMatchObject({
        placeholder: 'empty',
        blurDataURL: undefined,
      })
      expect(image.style.backgroundImage).toBe('')
    }
    expect(container.querySelector('link[rel="preload"]')).toBeNull()
    expect(document.head.querySelector('link[rel="preload"][href*="/media/tour.png"]')).toBeNull()
  })

  it('omits governed unpublished media from real catalog cards and every hero slot', () => {
    const governed = buildWingsGoCatalogCard({
      now: new Date('2026-01-01T00:00:00.000Z'),
      product: { id: 1, site: 7, slug: 'cms-tour', title: 'CMS tour', _status: 'published',
        wrapperPage: 9, heroMedia: { ...resource,
          governance: { managedBy: 'wingsgroup-v3', publicationState: 'pending' } } },
      wrapper: { id: 9, site: 7, pathname: '/tour/cms-tour', _status: 'published' },
      departures: [{ id: 11, site: 7, tourProduct: 1, _status: 'published',
        departureDate: '2027-01-01T00:00:00.000Z' }],
    })!
    expect(governed.image).toBeNull()
    const { container } = render(<>
      <WingsGoTourCard card={governed} />
      <WingsGoHeroTourRow tour={governed} />
      <WingsGoHeroFeatureTile card={governed} />
      <WingsGoHeroSideTile card={governed} />
    </>)
    expect(container.querySelectorAll('source')).toHaveLength(0)
    expect(container.querySelector('img')).toBeNull()
    expect(container.innerHTML).not.toContain('/media/tour')
    expect(container.querySelector('link[rel="preload"]')).toBeNull()
  })

  it('keeps URL-only simulator cards and absent images compatible', () => {
    const legacy = { ...card, image: { alt: 'Simulator image', url: '/media/simulator.jpg' } }
    const { container, rerender } = render(<WingsGoTourCard card={legacy} />)
    expect(container.querySelector('picture')).toBeNull()
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/media/simulator.jpg')
    rerender(<WingsGoHeroTourRow tour={legacy} />)
    expect(container.querySelector('img')?.getAttribute('alt')).toBe('Simulator image')
    rerender(<WingsGoHeroSideTile card={{ ...card, image: null }} />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('[role="img"]')).not.toBeNull()
  })
})
