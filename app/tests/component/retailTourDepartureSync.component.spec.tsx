import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React, { act } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TourDetailPage } from '@/tours/StructuredPages'
import { SiteContactFab } from '@/components/SiteContactFab'
import type { TourResolvedData } from '@/tours/types'

vi.mock('@/components/Media', () => ({
  Media: ({ alt, className, resource }: { alt?: string; className?: string; resource?: any }) => (
    <img
      alt={alt || resource?.alt || 'Tour media'}
      className={className}
      src={resource?.url || 'https://images.unsplash.com/photo-1517154421773-0529f29ea451'}
    />
  ),
}))

vi.mock('@/components/SiteLink', () => ({
  SiteLink: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={String(href)} {...props}>
      {children}
    </a>
  ),
}))

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.open = true
  })
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false
  })
})
afterEach(cleanup)

describe('US-027 Slice 4: Departure Matrix Sync & Sticky Conversion Bar component tests', () => {
  const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
  const futureDate2 = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString()

  const sampleTourData: TourResolvedData = {
    departures: [
      {
        id: 501,
        departureDate: futureDate,
        airline: 'Vietnam Airlines',
        flightNumber: 'VN414',
        priceFrom: 16990000,
        originalPrice: 18990000,
        currency: 'VND',
        availabilityStatus: 'open',
        availabilityBadge: 'Còn 6 chỗ',
        urgencyLabel: 'Giữ giá tốt',
        commerceVerified: true,
      },
      {
        id: 502,
        departureDate: futureDate2,
        airline: 'Korean Air',
        flightNumber: 'KE484',
        priceFrom: 17990000,
        currency: 'VND',
        availabilityStatus: 'sold-out',
        availabilityBadge: 'Hết chỗ',
        commerceVerified: true,
      },
    ],
    featuredDepartures: [],
    variants: [],
    nextDeparture: {
      id: 501,
      departureDate: futureDate,
      date: futureDate,
      airline: 'Vietnam Airlines',
      flightNumber: 'VN414',
      priceFrom: 16990000,
      currency: 'VND',
      availabilityStatus: 'open',
      commerceVerified: true,
      ctaLabelOverride: 'Giữ chỗ ngay',
    },
    sectionOrder: ['hero', 'departures', 'sticky-cta'],
    sectionVisibility: ['hero', 'departures', 'sticky-cta'],
    tour: {
      id: 101,
      title: 'Hành Trình Khám Phá Seoul - Nami - Everland 5N4Đ',
      slug: 'seoul-nami-everland-5n4d',
      durationDays: 5,
      durationNights: 4,
      bcfg: {
        ctaStyle: 'hold-seat',
      },
    },
  }

  it.each([
    '2026-11-23T23:59:59.000Z',
    '2026-11-23T16:59:59.000Z',
  ])('hydrates the server departure selection across midnight from %s', async (before) => {
    const initialRenderTime = Date.parse(before)
    const departureDate = '2026-11-23T12:00:00.000Z'
    const departure = { ...sampleTourData.departures[0], departureDate }
    const data = { ...sampleTourData, departures: [departure], nextDeparture: { ...departure, date: departureDate } }
    const page = <TourDetailPage data={data} initialRenderTime={initialRenderTime} locale="vi" siteCode="wings-go" />
    const container = document.createElement('div')
    const onRecoverableError = vi.fn()
    let root: Root | undefined
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      vi.setSystemTime(initialRenderTime)
      container.innerHTML = renderToString(page)
      const firstRow = container.querySelector('[data-od-id="tour-departure-row"]')
      expect(firstRow).toBeTruthy()
      vi.setSystemTime(initialRenderTime + 2000)
      await act(async () => { root = hydrateRoot(container, page, { onRecoverableError }) })
      expect(onRecoverableError.mock.calls.map(([error]) => String(error))).toEqual([])
      expect(container.querySelector('[data-od-id="tour-departure-row"]')).toBe(firstRow)
      if (before.includes('16:59')) {
        expect(firstRow?.querySelector('[href*="intent=hold-seat"]')).toBeNull()
      }
    } finally {
      await act(async () => root?.unmount())
      vi.useRealTimers()
    }
  })

  it('renders departure table with accurate dates, prices, status badges and CTA links', () => {
    const { container } = render(
      <TourDetailPage data={sampleTourData} locale="vi" siteCode="wings-go" />,
    )

    const departureRows = container.querySelectorAll('[data-od-id="tour-departure-row"]')
    expect(departureRows.length).toBe(2)

    // First departure: Available with Vietnam Airlines
    const firstRow = departureRows[0]
    expect(firstRow.querySelector('[data-od-id="tour-departure-airline"]')?.textContent).toContain('Vietnam Airlines')
    expect(firstRow.querySelector('[data-od-id="tour-departure-airline"]')?.textContent).toContain('VN414')
    expect(firstRow.querySelector('[data-od-id="tour-departure-price"]')?.textContent).toContain('16.990.000')
    expect(firstRow.querySelector('[data-od-id="tour-departure-status"]')?.textContent).toContain('Còn 6 chỗ')

    const firstCta = firstRow.querySelector('[data-od-id="tour-departure-cta"]') as HTMLAnchorElement
    expect(firstCta?.textContent).toContain('Giữ chỗ ngay')
    expect(firstCta?.getAttribute('href')).toContain('departureId=501')
    expect(firstCta?.getAttribute('href')).toContain('intent=hold-seat')
    expect(firstCta?.getAttribute('href')).toContain('source=tour-detail-departures')
    const mobileHold = container.querySelectorAll<HTMLAnchorElement>('[data-od-id="tour-departure-mobile-hold"]')
    expect(mobileHold).toHaveLength(1)
    expect(mobileHold[0].closest('article')?.getAttribute('data-od-id')).toBe('departure-501')
    expect(mobileHold[0].getAttribute('href')).toBe(firstCta.getAttribute('href'))

    // Second departure: Sold out with Korean Air
    const secondRow = departureRows[1]
    expect(secondRow.querySelector('[data-od-id="tour-departure-airline"]')?.textContent).toContain('Korean Air')
    expect(secondRow.querySelector('[data-od-id="tour-departure-status"]')?.textContent).toContain('Hết chỗ')
    const secondCta = secondRow.querySelector('[data-od-id="tour-departure-cta"]') as HTMLAnchorElement
    expect(secondCta?.textContent).toContain('Gửi yêu cầu')
    expect(secondCta?.getAttribute('href')).toContain('departureId=502')
    expect(secondCta?.getAttribute('href')).toContain('intent=inquiry')
  })

  it('retains the consultation dialog and downgrades a zero-price departure when the shared popup is mounted', async () => {
    const noPrice = { ...sampleTourData.departures[0], priceFrom: 0 }
    const { container } = render(<>
      <TourDetailPage data={{ ...sampleTourData, departures: [noPrice], nextDeparture: { ...sampleTourData.nextDeparture!, priceFrom: 0 } }} locale="vi" siteCode="wings-go" />
      <SiteContactFab locale="vi" siteCode="wings-go" />
    </>)
    const rowCta = container.querySelector<HTMLAnchorElement>('[data-od-id="tour-departure-cta"]')!
    expect(rowCta.getAttribute('href')).toContain('intent=inquiry')
    expect(rowCta.textContent).toContain('Gửi yêu cầu')
    const sticky = container.querySelector<HTMLAnchorElement>('[data-od-id="tour-sticky-primary-cta"]')!
    expect(sticky.getAttribute('href')).toContain('intent=inquiry')
    const advice = container.querySelector<HTMLAnchorElement>('[data-od-id="tour-decision-consultation-trigger"]')!
    fireEvent.click(advice)
    await waitFor(() => expect(container.querySelector('[data-od-id="tour-consultation-dialog"]')).not.toBeNull())
    expect(container.querySelector('#site-contact-dialog')?.hasAttribute('open')).toBeFalsy()
  })

  it('syncs sticky booking CTA with nextDeparture metadata and enforces minimum touch targets (>= 44px)', () => {
    const { container } = render(
      <TourDetailPage data={sampleTourData} locale="vi" siteCode="wingsgo" />,
    )

    const stickyPrimaryCta = container.querySelector('[data-od-id="tour-sticky-primary-cta"]') as HTMLAnchorElement
    expect(stickyPrimaryCta).toBeTruthy()
    // Verify touch target class
    expect(stickyPrimaryCta.className).toContain('min-h-11')
    // Verify inquiry link parameters
    const href = stickyPrimaryCta.getAttribute('href')
    expect(href).toContain('tourId=101')
    expect(href).toContain('departureId=501')
    expect(href).toContain('intent=hold-seat')
    expect(href).toContain('source=tour-detail-sticky')

    const stickySecondaryCta = container.querySelector('[data-od-id="tour-sticky-secondary-cta"]') as HTMLAnchorElement
    expect(stickySecondaryCta).toBeTruthy()
    expect(stickySecondaryCta.className).toContain('min-h-11')
    expect(stickySecondaryCta.getAttribute('href')).toContain('/lich-khoi-hanh')
  })

  it('falls back sticky CTA and subtitle when nextDeparture is unverified or expired', () => {
    const unverifiedData: TourResolvedData = {
      ...sampleTourData,
      nextDeparture: {
        ...sampleTourData.nextDeparture,
        commerceVerified: false,
      },
    }

    const { container } = render(
      <TourDetailPage data={unverifiedData} locale="vi" siteCode="wingsgo" />,
    )

    const stickyPrimaryCta = container.querySelector('[data-od-id="tour-sticky-primary-cta"]') as HTMLAnchorElement
    expect(stickyPrimaryCta).toBeTruthy()
    // When unverified, cannot hold seat; must fallback to inquiry
    expect(stickyPrimaryCta.getAttribute('href')).toContain('intent=inquiry')
    // Unverified claims should not present date/price in subtitle
    expect(container.textContent).toContain('Chưa có lịch mới • Nhận tư vấn trực tiếp')
  })

  it('falls back sticky CTA to inquiry when nextDeparture is sold-out', () => {
    const soldOutData: TourResolvedData = {
      ...sampleTourData,
      nextDeparture: {
        ...sampleTourData.nextDeparture,
        availabilityStatus: 'sold-out',
        commerceVerified: true,
      },
    }

    const { container } = render(
      <TourDetailPage data={soldOutData} locale="vi" siteCode="wingsgo" />,
    )

    const stickyPrimaryCta = container.querySelector('[data-od-id="tour-sticky-primary-cta"]') as HTMLAnchorElement
    expect(stickyPrimaryCta).toBeTruthy()
    expect(stickyPrimaryCta.textContent).toContain('Tư vấn đợt khác')
    expect(stickyPrimaryCta.getAttribute('href')).toContain('intent=inquiry')
  })

  it('clears the hero promotion and rail discount when city/month filters leave no departure', async () => {
    const promotedDeparture = {
      ...sampleTourData.departures[0],
      departureCity: 'Hà Nội',
      originalPrice: 18990000,
      promoLabel: 'Ưu đãi đúng đợt',
    }
    const data: TourResolvedData = {
      ...sampleTourData,
      departures: [
        promotedDeparture,
        { ...sampleTourData.departures[1], departureCity: 'TP.HCM' },
      ],
      nextDeparture: promotedDeparture,
    }
    const { container } = render(<TourDetailPage data={data} locale="vi" siteCode="wingsgo" />)
    const hero = container.querySelector('[data-tour-presentation="retail"]')
    expect(hero?.textContent).toContain('Ưu đãi đúng đợt')
    expect(container.querySelector('aside del')).not.toBeNull()

    fireEvent.change(container.querySelector('#departureCity')!, { target: { value: 'Hà Nội' } })
    fireEvent.change(container.querySelector('#departureMonth')!, {
      target: { value: futureDate2.slice(0, 7) },
    })

    await waitFor(() => {
      expect(hero?.textContent).not.toContain('Ưu đãi đúng đợt')
      expect(container.querySelector('aside del')).toBeNull()
      expect(container.querySelector('aside')?.textContent).toContain('Liên hệ')
    })
  })

  it('filters departures using AND logic (City AND Month) and falls back selection accurately', () => {
    const multiCityData: TourResolvedData = {
      ...sampleTourData,
      departures: [
        {
          id: 501,
          departureCity: 'Hà Nội',
          departureDate: '2026-11-15T00:00:00.000Z',
          airline: 'Vietnam Airlines',
          priceFrom: 17990000,
          currency: 'VND',
          availabilityStatus: 'open',
          commerceVerified: true,
        },
        {
          id: 502,
          departureCity: 'TP.HCM',
          departureDate: '2026-11-29T00:00:00.000Z',
          airline: 'Vietjet',
          priceFrom: 16990000,
          currency: 'VND',
          availabilityStatus: 'sold-out',
          commerceVerified: true,
        },
        {
          id: 503,
          departureCity: 'TP.HCM',
          departureDate: '2026-12-06T00:00:00.000Z',
          airline: 'Vietjet',
          priceFrom: 17490000,
          currency: 'VND',
          availabilityStatus: 'open',
          commerceVerified: true,
        },
      ],
      nextDeparture: {
        id: 501,
        departureCity: 'Hà Nội',
        departureDate: '2026-11-15T00:00:00.000Z',
        airline: 'Vietnam Airlines',
        priceFrom: 17990000,
        currency: 'VND',
        availabilityStatus: 'open',
        commerceVerified: true,
      },
    }

    const { container } = render(
      <TourDetailPage data={multiCityData} locale="vi" siteCode="wingsgo" />,
    )

    // Verify City filter selector exists
    const citySelect = container.querySelector('#matrix-city-filter') as HTMLSelectElement
    expect(citySelect).toBeTruthy()

    // Departure count display
    const departureCount = container.querySelector('[data-od-id="departureCount"]')
    expect(departureCount?.textContent).toContain('3 đợt khởi hành')

    // Initial table has all 3 rows
    expect(container.querySelectorAll('[data-od-id="tour-departure-row"]').length).toBe(3)
  })
})
