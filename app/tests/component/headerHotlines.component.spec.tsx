import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }))
const mocks = vi.hoisted(() => ({ pathname: '/' }))
vi.mock('@/providers/SitePath', () => ({ useSitePublicPathname: () => mocks.pathname }))
vi.mock('@/components/SiteLink', () => ({
  SiteLink: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={String(href)} {...props}>{children}</a>
  ),
}))
vi.mock('@/components/Link', () => ({ CMSLink: () => null }))

import { HeaderNav } from '@/Header/Nav'

afterEach(() => {
  cleanup()
  mocks.pathname = '/'
  document.head.querySelectorAll('[data-tour-nav-test]').forEach((element) => element.remove())
})

describe('WingsGo hotline navigation', () => {
  it('recovers EN availability from current page metadata after client navigation', async () => {
    const canonical = document.createElement('link')
    canonical.rel = 'canonical'
    canonical.href = 'https://wingsgo.vn/'
    canonical.setAttribute('data-tour-nav-test', '')
    const english = document.createElement('link')
    english.rel = 'alternate'
    english.hreflang = 'en'
    english.href = 'https://wingsgo.vn/en/tour/first'
    english.setAttribute('data-tour-nav-test', '')
    document.head.append(canonical, english)
    const props = { data: { navItems: [] }, defaultLocale: 'vi' as const,
      resolvedLocale: 'vi' as const, siteCode: 'wings-go', supportedLocales: ['vi', 'en'] as ('vi' | 'en')[] }
    const { container, rerender } = render(<HeaderNav {...props} />)
    mocks.pathname = '/tour/first'
    rerender(<HeaderNav {...props} />)
    expect(container.querySelector('a[data-locale-code="en"]')).toBeNull()
    canonical.href = 'https://wingsgo.vn/tour/first'
    await waitFor(() => expect(container.querySelector('a[data-locale-code="en"]')?.getAttribute('href')).toBe('/en/tour/first'))
    mocks.pathname = '/tour/second'
    rerender(<HeaderNav {...props} />)
    expect(container.querySelector('a[data-locale-code="en"]')).toBeNull()
    canonical.href = 'https://wingsgo.vn/tour/second'
    english.href = 'https://wingsgo.vn/en/tour/second'
    await waitFor(() => expect(container.querySelector('a[data-locale-code="en"]')?.getAttribute('href')).toBe('/en/tour/second'))
    english.remove()
    await waitFor(() => expect(container.querySelector('a[data-locale-code="en"]')).toBeNull())
    english.href = 'https://wingsgo.vn/en/tour/second'
    document.head.append(english)
    await waitFor(() => expect(container.querySelector('a[data-locale-code="en"]')).toBeTruthy())
    mocks.pathname = '/'
    canonical.href = 'https://wingsgo.vn/'
    english.remove()
    rerender(<HeaderNav {...props} />)
    mocks.pathname = '/tour/second'
    rerender(<HeaderNav {...props} />)
    expect(container.querySelector('a[data-locale-code="en"]')).toBeNull()
    canonical.href = 'https://wingsgo.vn/tour/second'
    await waitFor(() => expect(container.querySelector('a[data-locale-code="en"]')).toBeNull())
  })
  it('revokes the initial layout grant permanently after current metadata removes EN', async () => {
    mocks.pathname = '/tour/live'
    const props = { data: { navItems: [] }, defaultLocale: 'vi' as const,
      resolvedLocale: 'vi' as const, siteCode: 'wings-go', supportedLocales: ['vi', 'en'] as ('vi' | 'en')[] }
    const canonical = document.createElement('link')
    canonical.rel = 'canonical'
    canonical.href = 'https://wingsgo.vn/tour/live'
    canonical.setAttribute('data-tour-nav-test', '')
    const english = document.createElement('link')
    english.rel = 'alternate'
    english.hreflang = 'en'
    english.href = 'https://wingsgo.vn/en/tour/live'
    english.setAttribute('data-tour-nav-test', '')
    document.head.append(canonical, english)
    const { container, rerender } = render(
      <HeaderNav {...props} tourPageLocales={{ path: '/tour/live', locales: ['vi', 'en'] }} />,
    )
    await waitFor(() => expect(container.querySelector('a[data-locale-code="en"]')?.getAttribute('href')).toBe('/en/tour/live'))
    english.remove()
    await waitFor(() => expect(container.querySelector('a[data-locale-code="en"]')).toBeNull())
    canonical.remove()
    await waitFor(() => expect(container.querySelector('a[data-locale-code="en"]')).toBeNull())
    mocks.pathname = '/tour/untranslated'
    rerender(<HeaderNav {...props} tourPageLocales={{ path: '/tour/live', locales: ['vi', 'en'] }} />)
    expect(container.querySelector('a[data-locale-code="en"]')).toBeNull()
    rerender(<HeaderNav {...props} siteCode="wing-side" />)
    expect(container.querySelector('a[data-locale-code="en"]')).toBeTruthy()
  })
  it('hides rejected English publication links for WingsGo without changing another tenant', () => {
    const { container, rerender } = render(
      <HeaderNav data={{ navItems: [] }} defaultLocale="vi" resolvedLocale="vi" siteCode="wings-go" supportedLocales={['vi', 'en']} />,
    )
    expect(container.querySelector('a[data-locale-code="en"]')).toBeNull()
    expect(container.querySelector('a[data-locale-code="vi"]')?.getAttribute('href')).toBe('/')
    rerender(
      <HeaderNav data={{ navItems: [] }} defaultLocale="vi" resolvedLocale="vi" siteCode="wings-plus" supportedLocales={['vi', 'en']} />,
    )
    expect(container.querySelector('a[data-locale-code="en"]')?.getAttribute('href')).toBe('/en')
  })
  it('keeps the main number callable and opens supplementary numbers with keyboard dismissal', () => {
    const { container } = render(
      <HeaderNav data={{ navItems: [] }} publicPathname="/" resolvedLocale="vi" siteCode="wings-go" />,
    )
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    expect(nav.querySelector('a[href="tel:0948786775"]')).toBeTruthy()
    const toggle = within(nav).getByRole('button', { name: /hotline/i })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    const popupID = toggle.getAttribute('aria-controls')!
    const popup = document.getElementById(popupID)!
    expect(popup).toBeTruthy()
    expect(Array.from(popup.querySelectorAll('a[href^="tel:"]'), (link) => link.getAttribute('href')))
      .toEqual(['tel:0915250101', 'tel:0915260101'])
    popup.querySelector<HTMLAnchorElement>('a')!.focus()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(toggle)
    fireEvent.click(toggle)
    fireEvent.mouseDown(document.body)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    const ids = Array.from(container.querySelectorAll('[id]'), (element) => element.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('lists three numbers in the mobile navigation and respects an empty CMS list', () => {
    const { container, rerender } = render(
      <HeaderNav data={{ navItems: [] }} publicPathname="/" resolvedLocale="vi" siteCode="wings-go" />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Mở điều hướng' }))
    for (const phone of ['0948786775', '0915250101', '0915260101']) {
      expect(container.querySelector(`a[href="tel:${phone}"]`)).toBeTruthy()
    }
    rerender(
      <HeaderNav data={{ navItems: [] }} hotlines={[]} publicPathname="/" resolvedLocale="vi" siteCode="wings-go" />,
    )
    expect(container.querySelector('a[href^="tel:"]')).toBeNull()
  })
})
