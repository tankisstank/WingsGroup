import { cleanup, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ candidates: vi.fn() }))
vi.mock('@/tours/queries', () => ({ getHomepageDepartureCandidates: state.candidates }))
vi.mock('@/components/SiteLink', () => ({ SiteLink: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props}>{children}</a> }))
vi.mock('@/tours/WingsGoTourCard', () => ({ WingsGoTourCard: () => <div>Existing featured tours</div> }))

import { WingsGoHomepageSections } from '@/tours/WingsGoHomepageSections'

const policy = {
  version: 1,
  routes: [{ key: 'combined', labelVi: 'Tuyến kết hợp QA', labelEn: 'Combined QA', minimumWorkingDays: 7, markets: [], tourProductIDs: [11] }],
  calendars: [{ year: 2026, holidays: [], substituteHolidays: [], sourceUrl: 'https://example.test/synthetic', preparedBy: 'PRIVATE_SYNTHETIC_PREPARER', confirmedBy: 'PRIVATE_SYNTHETIC_REVIEWER', confirmedAt: '2026-11-01T00:00:00Z' }],
}
const selected = {
  id: 22,
  tourProduct: { id: 11, title: 'Selected combined tour', slug: 'selected-tour', market: 'japan' },
  departureDate: '2026-11-16T00:00:00Z',
  airline: 'Selected airline QA',
  currency: 'USD',
  priceFrom: 2345,
  isFeatured: true,
  commerceVerified: true,
  availabilityStatus: 'open',
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-11-04T03:00:00Z'))
  state.candidates.mockReset().mockResolvedValue([selected])
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('US094 homepage route selection rendering', () => {
  it('renders configured route and exact departure CTA without private calendar metadata', async () => {
    const { container } = render(await WingsGoHomepageSections({ locale: 'vi', policy }))
    expect(screen.getByText('Tuyến kết hợp QA')).toBeTruthy()
    expect(screen.getByText('Selected combined tour')).toBeTruthy()
    expect(screen.getByText('Selected airline QA')).toBeTruthy()
    const href = screen.getByRole('link', { name: 'Giữ chỗ ngay' }).getAttribute('href') || ''
    const query = new URL(href, 'https://example.test').searchParams
    expect(query.get('departureId')).toBe('22')
    expect(query.get('tourId')).toBe('11')
    expect(query.get('tourTitle')).toBe(selected.tourProduct.title)
    expect(query.get('departureDate')).toBe('2026-11-16')
    expect(container.textContent).not.toContain('PRIVATE_SYNTHETIC')
    expect(container.innerHTML).not.toContain('example.test/synthetic')
  })
  it('shows an empty route with full-schedule path when no eligible departure', async () => {
    state.candidates.mockResolvedValue([{ ...selected, departureDate: '2026-11-09T00:00:00Z' }])
    render(await WingsGoHomepageSections({ locale: 'vi', policy }))
    expect(screen.queryByText('Selected combined tour')).toBeNull()
    const links = screen.getAllByRole('link', { name: 'Xem toàn bộ lịch' })
    expect(links.length).toBeGreaterThanOrEqual(2)
    expect(links.every((element) => element.getAttribute('href') === '/lich-khoi-hanh')).toBe(true)
  })
  it('uses English labels and full-schedule empty-state copy', async () => {
    render(await WingsGoHomepageSections({ locale: 'en', policy: { ...policy, calendars: [] } }))
    expect(screen.getByText('Combined QA')).toBeTruthy()
    expect(screen.queryByText('Selected combined tour')).toBeNull()
    expect(screen.getAllByRole('link', { name: 'View all departures' }).length).toBeGreaterThanOrEqual(2)
  })
  it('does not revive legacy nearest selection when policy invalid or absent', async () => {
    render(await WingsGoHomepageSections({ locale: 'vi', policy: { version: 99 } }))
    expect(screen.queryByText('Selected combined tour')).toBeNull()
    cleanup()
    render(await WingsGoHomepageSections({ locale: 'en' }))
    expect(screen.queryByText('Selected combined tour')).toBeNull()
  })
})
