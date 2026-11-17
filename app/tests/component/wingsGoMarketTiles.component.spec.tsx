import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const replace = vi.fn()

vi.mock('next/navigation', () => ({
  usePathname: () => '/tour',
  useRouter: () => ({ replace }),
}))

import { WingsGoMarketTiles } from '@/tours/WingsGoMarketTiles'
import type { Media } from '@/payload-types'
import type { WingsGoCatalogMarketSummary } from '@/tours/wingsGoCatalog'

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const sampleMarkets: WingsGoCatalogMarketSummary[] = [
  {
    count: 12,
    image: {
      alt: 'Tokyo Japan',
      url: 'https://images.unsplash.com/japan.jpg',
    },
    lowestPrice: {
      currency: 'VND',
      kind: 'verified',
      originalPrice: 19900000,
      value: 17900000,
    },
    market: 'japan',
  },
  {
    count: 1,
    image: null,
    lowestPrice: null,
    market: 'korea',
  },
  {
    count: 5,
    image: null,
    lowestPrice: {
      currency: 'VND',
      kind: 'verified',
      value: 9900000,
    },
    market: 'thailand',
  },
]

const resource: Media = {
  id: 12,
  site: 7,
  alt: 'CMS resource alt',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-02-01T00:00:00.000Z',
  url: '/media/japan.png',
  width: 1600,
  height: 1000,
  sizes: {
    'wingsgroup-v3-640-avif': { url: '/media/japan-640.avif', width: 503 },
    'wingsgroup-v3-960-avif': { url: '/media/duplicate-width.avif', width: 503 },
    'wingsgroup-v3-1440-avif': { url: '/media/missing-width.avif' },
    'wingsgroup-v3-640-webp': { filename: 'japan-640.webp', width: 503 },
  },
}

describe('US-092 Phase 4: WingsGoMarketTiles', () => {
  let originalScrollTo: typeof window.scrollTo
  let scrollToMock: ReturnType<typeof vi.fn>
  let scrollIntoViewMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    originalScrollTo = window.scrollTo
    scrollToMock = vi.fn()
    window.scrollTo = scrollToMock as never

    scrollIntoViewMock = vi.fn()
    window.HTMLElement.prototype.scrollIntoView = scrollIntoViewMock as never

    // Reset window.location.search
    window.history.pushState({}, '', '/tour')
  })

  afterEach(() => {
    window.scrollTo = originalScrollTo
  })

  it('renders nothing when markets is empty or null', () => {
    const { container: emptyContainer } = render(
      <WingsGoMarketTiles locale="vi" markets={[]} />,
    )
    expect(emptyContainer.firstElementChild).toBeNull()

    const { container: nullContainer } = render(
      <WingsGoMarketTiles locale="vi" markets={undefined} />,
    )
    expect(nullContainer.firstElementChild).toBeNull()
  })

  it('renders market tiles with localized labels, counts, and prices in VI', () => {
    render(<WingsGoMarketTiles locale="vi" markets={sampleMarkets} selectedMarket="japan" />)

    // Heading & kicker
    expect(screen.getByText('Điểm đến phổ biến')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Khám phá theo thị trường' })).toBeTruthy()

    // Market labels
    expect(screen.getByRole('button', { name: /Nhật Bản/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Hàn Quốc/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Thái Lan/ })).toBeTruthy()

    // Tour counts in VI
    expect(screen.getByText('12 tour')).toBeTruthy()
    expect(screen.getByText('1 tour')).toBeTruthy()
    expect(screen.getByText('5 tour')).toBeTruthy()

    // Verified price and contact price
    expect(screen.getByText('17.900.000 ₫')).toBeTruthy()
    expect(screen.getByText('Liên hệ để nhận giá mới nhất')).toBeTruthy()

    // aria-pressed state
    const japanBtn = screen.getByRole('button', { name: /Nhật Bản/ })
    const koreaBtn = screen.getByRole('button', { name: /Hàn Quốc/ })
    expect(japanBtn.getAttribute('aria-pressed')).toBe('true')
    expect(koreaBtn.getAttribute('aria-pressed')).toBe('false')
  })

  it('renders market tiles in EN without Vietnamese text and with correct singular/plural counts', () => {
    const VIETNAMESE_CHAR_REGEX =
      /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i

    const { container } = render(
      <WingsGoMarketTiles locale="en" markets={sampleMarkets} selectedMarket="korea" />,
    )

    // Heading & kicker in EN
    expect(screen.getByText('Popular destinations')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Explore by market' })).toBeTruthy()

    // Market labels in EN
    expect(screen.getByRole('button', { name: /Japan/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /South Korea/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Thailand/ })).toBeTruthy()

    // Tour counts in EN: singular "1 tour", plural "12 tours", "5 tours"
    expect(screen.getByText('12 tours')).toBeTruthy()
    expect(screen.getByText('1 tour')).toBeTruthy()
    expect(screen.getByText('5 tours')).toBeTruthy()

    // Contact price in EN
    expect(screen.getByText('Contact us for latest pricing')).toBeTruthy()

    // No Vietnamese characters
    const textElements = container.querySelectorAll('h2, h3, p, span, button')
    for (const el of textElements) {
      expect(el.textContent || '').not.toMatch(VIETNAMESE_CHAR_REGEX)
    }
  })

  it('renders image when present and fallback gradient tile when image is null (no broken images)', () => {
    const { container } = render(
      <WingsGoMarketTiles locale="vi" markets={sampleMarkets} />,
    )

    // Japan has image
    const img = container.querySelector('img')
    expect(img).toBeTruthy()
    expect(img?.getAttribute('src')).toBe('https://images.unsplash.com/japan.jpg')
    expect(img?.getAttribute('alt')).toBe('Tokyo Japan')
    expect(img?.getAttribute('loading')).toBe('lazy')
    expect(container.querySelector('picture')).toBeNull()
    expect(container.querySelectorAll('img')).toHaveLength(1)

    // Korea and Thailand have no image -> SVG fallback icon rendered
    const svgs = container.querySelectorAll('svg')
    expect(svgs.length).toBeGreaterThanOrEqual(2)
  })

  it('renders generated derivatives through real ImageMedia with the existing lazy tile frame', () => {
    const { container } = render(
      <WingsGoMarketTiles markets={[{
        ...sampleMarkets[0],
        image: { alt: 'Tokyo Japan', url: '/media/japan.png', resource },
      }]} />,
    )
    const picture = container.querySelector('picture')!
    expect(picture.className).toBe('block absolute inset-0 h-full w-full')
    expect(picture.querySelectorAll('source')).toHaveLength(2)
    const avif = picture.querySelector('source[type="image/avif"]')!
    expect(avif.getAttribute('srcset')).toMatch(/japan-640\.avif\?[^ ]+ 503w$/)
    expect(avif.getAttribute('srcset')).not.toMatch(/640w|1440w|duplicate-width|missing-width/)
    expect(picture.querySelector('source[type="image/webp"]')?.getAttribute('srcset'))
      .toMatch(/\/media\/japan-640\.webp\?[^ ]+ 503w$/)
    // Default container widths minus padding and gap-4, divided by the 2/3/4/5-column grid.
    const sizes = '(min-width: 1376px) 15.6rem, (min-width: 1280px) 14.4rem, (min-width: 1024px) 14.25rem, (min-width: 768px) 14rem, (min-width: 640px) 12rem, calc((100vw - 3rem) / 2)'
    expect(avif.getAttribute('sizes')).toBe(sizes)
    expect(picture.querySelector('source[type="image/webp"]')?.getAttribute('sizes')).toBe(sizes)
    const image = picture.querySelector('img')!
    expect(image.getAttribute('srcset')).toBeNull()
    expect(image.getAttribute('data-nimg')).toBe('fill')
    expect(image.getAttribute('alt')).toBe('Tokyo Japan')
    expect(image.getAttribute('loading')).toBe('lazy')
    expect(image.getAttribute('src')).toContain('/media/japan.png?')
    expect(image.getAttribute('src')).not.toContain('/_next/image')
    expect(image.getAttribute('fetchpriority')).not.toBe('high')
    expect(image.className).toBe('object-cover transition-transform duration-300 group-hover:scale-105')
    expect(image.style.backgroundImage).toBe('')
    expect(container.querySelectorAll('img')).toHaveLength(1)
    expect(container.querySelector('link[rel="preload"]')).toBeNull()
    expect(document.head.querySelector('link[rel="preload"][href*="/media/japan.png"]')).toBeNull()
    const button = image.closest('button')!
    expect(button.className).toContain('min-h-[140px]')
    expect(button.className).toContain('rounded-[20px]')
    expect(screen.getByRole('group').className)
      .toBe('grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5')
  })

  it.each([undefined, {
    'wingsgroup-v3-640-avif': { url: '/media/no-width.avif' },
  }])('uses only the original when generated derivatives are absent or lack dimensions', (sizes) => {
    const { container } = render(
      <WingsGoMarketTiles locale="en" markets={[{
        ...sampleMarkets[0],
        image: { alt: '', url: '/media/japan.png', resource: { ...resource, sizes } },
      }]} />,
    )
    expect(container.querySelector('source')).toBeNull()
    expect(container.querySelectorAll('img')).toHaveLength(1)
    const image = container.querySelector('img')!
    expect(image.getAttribute('src')).toContain('/media/japan.png?')
    expect(image.getAttribute('alt')).toBe('Japan')
    expect(image.getAttribute('loading')).toBe('lazy')
    expect(container.innerHTML).not.toContain('no-width.avif')
  })

  it('keeps native keyboard focus and keyboard-origin click filtering with responsive images', () => {
    window.history.pushState({}, '', '/tour?season=autumn&offset=12&cursor=old')
    render(<WingsGoMarketTiles markets={[{
      ...sampleMarkets[0],
      image: { alt: 'Tokyo Japan', url: '/media/japan.png', resource },
    }]} />)
    const button = screen.getByRole('button', { name: /Nhật Bản/ }) as HTMLButtonElement
    expect(button.type).toBe('button')
    expect(button.tabIndex).toBe(0)
    expect(button.className).toContain('focus-visible:ring-2')
    button.focus()
    expect(document.activeElement).toBe(button)
    // jsdom cannot synthesize native Enter/Space activation; exercise its zero-detail click contract.
    fireEvent.click(button, { detail: 0 })
    expect(replace).toHaveBeenCalledExactlyOnceWith('/tour?season=autumn&market=japan', { scroll: false })
  })

  it('click builds URL: sets market, preserves other active filters, drops offset and cursor, and scrolls to #wingsgo-all-tours', () => {
    // Setup initial URL with existing filters and pagination
    window.history.pushState({}, '', '/tour?season=autumn&offset=12&cursor=dummyCursor')

    // Create target anchor in DOM
    const allToursSection = document.createElement('div')
    allToursSection.id = 'wingsgo-all-tours'
    document.body.appendChild(allToursSection)

    try {
      render(<WingsGoMarketTiles locale="vi" markets={sampleMarkets} />)

      const japanBtn = screen.getByRole('button', { name: /Nhật Bản/ })
      fireEvent.click(japanBtn)

      // router.replace must receive URL with market=japan, season=autumn, no offset or cursor
      expect(replace).toHaveBeenCalledTimes(1)
      const replacedUrl = replace.mock.calls[0][0] as string
      expect(replacedUrl).toContain('market=japan')
      expect(replacedUrl).toContain('season=autumn')
      expect(replacedUrl).not.toContain('offset')
      expect(replacedUrl).not.toContain('cursor')

      // router.replace must be called with { scroll: false }
      expect(replace.mock.calls[0][1]).toEqual({ scroll: false })

      // window.scrollTo must be called, and scrollIntoView must NEVER be called
      expect(scrollToMock).toHaveBeenCalled()
      expect(scrollIntoViewMock).not.toHaveBeenCalled()
    } finally {
      document.body.removeChild(allToursSection)
    }
  })

  it('clicking the active tile toggles off and clears market from URL', () => {
    window.history.pushState({}, '', '/tour?market=japan&season=spring')

    render(
      <WingsGoMarketTiles locale="vi" markets={sampleMarkets} selectedMarket="japan" />,
    )

    const japanBtn = screen.getByRole('button', { name: /Nhật Bản/ })
    fireEvent.click(japanBtn)

    expect(replace).toHaveBeenCalledTimes(1)
    const replacedUrl = replace.mock.calls[0][0] as string
    expect(replacedUrl).not.toContain('market=')
    expect(replacedUrl).toContain('season=spring')
  })

  it('respects prefers-reduced-motion: reduce when scrolling to target', () => {
    const allToursSection = document.createElement('div')
    allToursSection.id = 'wingsgo-all-tours'
    document.body.appendChild(allToursSection)

    const originalMatchMedia = window.matchMedia
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion: reduce'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))

    try {
      render(<WingsGoMarketTiles locale="vi" markets={sampleMarkets} />)

      const thailandBtn = screen.getByRole('button', { name: /Thái Lan/ })
      fireEvent.click(thailandBtn)

      expect(scrollToMock).toHaveBeenCalledWith(
        expect.objectContaining({
          behavior: 'auto',
        }),
      )
    } finally {
      window.matchMedia = originalMatchMedia
      document.body.removeChild(allToursSection)
    }
  })
})
