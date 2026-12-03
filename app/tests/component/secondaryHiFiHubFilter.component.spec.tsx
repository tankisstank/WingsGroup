import { cleanup, render, screen, within } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const bridge = vi.hoisted(() => vi.fn())

vi.mock('@/components/SiteLink', () => ({
  SiteLink: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={String(href)} {...props}>
      {children}
    </a>
  ),
}))
vi.mock('@/blocks/Form/Component', () => ({ FormBlock: () => null }))
vi.mock('@/tours/TourEnquiryContextBridge', () => ({ TourEnquiryContextBridge: ({ context }: { context: unknown }) => { bridge(context); return null } }))

import { SecondaryHiFiPage } from '@/components/WingsSideHiFi/SecondaryHiFiPage'
import type { WingsSideHiFiPageModel } from '@/utilities/wingsSideHiFiPageModel'

const card = (key: string, id: number) => ({
  duration: { days: 7, nights: 6 },
  hero: { alt: `${key} hero`, url: `/media/${key}.jpg` },
  href: `/en/tour/${key}-tour`,
  id,
  key,
  price: { currency: 'USD' as const, kind: 'from' as const, value: 1000 + id },
  summary: `Published ${key} tour`,
  title: `${key[0]!.toUpperCase()}${key.slice(1)} Tour`,
})

const model = (routeVariant: 'destinations' | 'styles'): WingsSideHiFiPageModel => ({
  enabled: true,
  hero: {},
  homeCuration: {
    destinationTours: ['hanoi', 'halong', 'hoian', 'hue', 'mekong', 'sapa'].map(card),
    featuredJourneys: [],
    issues: [],
    state: 'ready',
    styleTours: ['luxury', 'family', 'culture', 'adventure', 'wellness', 'romance'].map(
      (key, index) => card(key, index + 20),
    ),
  },
  isValid: true,
  issues: [],
  locale: 'en',
  routeContent: null,
  routePath: `/${routeVariant}`,
  routeVariant,
  sections: [],
})

afterEach(cleanup)

describe('WingSide category-first hub filters', () => {
  it.each(['en', 'vi', 'es', 'it', 'pt'])('offers calls and WhatsApp for both international numbers in %s', (locale) => {
    const contact: WingsSideHiFiPageModel = {
      ...model('destinations'),
      routePath: '/contact-us',
      routeVariant: 'contact',
      routeContent: { channels: [{ label: 'Phone', value: '0912910101', href: 'tel:+84903000222' }] },
    }
    const { container } = render(<SecondaryHiFiPage model={contact} publicPathname="/contact-us" locale={locale} />)
    const links = container.querySelectorAll<HTMLAnchorElement>('.ws-secondary-channel-list a')
    expect(Array.from(links, (link) => link.getAttribute('href'))).toEqual([
      'tel:+84915250101',
      'https://wa.me/84915250101',
      'tel:+84915260101',
      'https://wa.me/84915260101',
    ])
    expect(links[0].textContent).toContain('+84 915 250 101')
    expect(links[3].textContent).toContain('+84 915 260 101')
  })

  it.each([{ q: 'Hà Nội' }, { type: 'group' }])('installs hidden Contact context for q/type-only discovery without a textarea leak', (discovery) => {
    bridge.mockReset()
    render(<SecondaryHiFiPage model={{ ...model('destinations'), routeContent: { form: { fields: [], id: 1 }, formTitle: 'Contact' }, routePath: '/contact-us', routeVariant: 'contact' } as WingsSideHiFiPageModel} publicPathname="/contact-us" searchParams={{ source: 'journeys', ...discovery }} />)
    expect(bridge).toHaveBeenCalledWith(expect.objectContaining({ discovery }))
    expect(document.querySelector('textarea')).toBeNull()
  })
  it('shows only the destination selected by the Home CTA query', () => {
    render(
      <SecondaryHiFiPage
        model={model('destinations')}
        publicPathname="/destinations"
        searchParams={{ destination: 'hanoi' }}
      />,
    )

    expect(screen.getByTestId('destination-filter-status').textContent).toContain('Hanoi')
    const grid = screen.getByTestId('wingsside-hifi-dest-grid')
    expect(within(grid).getAllByRole('link')).toHaveLength(1)
    expect(within(grid).getByText('Hanoi Tour')).toBeTruthy()
    expect(within(grid).queryByText('Sapa Tour')).toBeNull()
    expect(within(grid).getByRole('link').getAttribute('href')).toBe('/en/tour/hanoi-tour')
  })

  it('shows only the travel style selected by the Home CTA query', () => {
    render(
      <SecondaryHiFiPage
        model={model('styles')}
        publicPathname="/styles"
        searchParams={{ style: 'romance' }}
      />,
    )

    expect(screen.getByTestId('style-filter-status').textContent).toContain('Romance')
    const grid = screen.getByTestId('wingsside-hifi-style-grid')
    expect(within(grid).getAllByRole('link')).toHaveLength(1)
    expect(within(grid).getByText('Romance Tour')).toBeTruthy()
    expect(within(grid).queryByText('Business Tour')).toBeNull()
    expect(within(grid).getByRole('link').getAttribute('href')).toBe('/en/tour/romance-tour')
  })
})
