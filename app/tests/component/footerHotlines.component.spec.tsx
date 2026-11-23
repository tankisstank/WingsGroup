import React from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SiteSetting } from '@/payload-types'

const context = vi.hoisted(() => ({
  site: { code: 'wings-go' },
  settings: null as Partial<SiteSetting> | null,
  locale: 'vi',
  publicPathname: '/',
}))

vi.mock('@/utilities/getSiteSettings', () => ({
  getCurrentSiteSettings: async () => context.settings as SiteSetting | null,
}))
vi.mock('@/utilities/siteContext', () => ({
  getCurrentSite: async () => context.site,
  getCurrentLocale: async () => context.locale,
  getCurrentPublicPathname: async () => context.publicPathname,
}))
vi.mock('@/providers/Theme/ThemeSelector', () => ({
  ThemeSelector: () => <button data-testid="theme-selector" type="button">Theme</button>,
}))
vi.mock('@/components/Logo/Logo', () => ({ Logo: () => <span>Logo</span> }))
vi.mock('@/components/SiteLink', () => ({
  SiteLink: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={String(href)} {...props}>{children}</a>
  ),
}))
vi.mock('@/components/Link', () => ({
  CMSLink: ({ url, label }: { url?: string; label?: string }) => <a href={url}>{label}</a>,
}))

import { Footer } from '@/Footer/Component'

afterEach(() => {
  cleanup()
  context.site = { code: 'wings-go' }
  context.settings = null
  context.locale = 'vi'
  context.publicPathname = '/'
})

describe('Footer CMS hotlines', () => {
  it.each([
    ['wings-group', 'vi'], ['wings-group', 'en'],
    ['wings-go', 'vi'], ['wings-go', 'en'],
  ])('reads the approved CMS office without legacy floor for %s/%s', async (siteCode, locale) => {
    context.site = { code: siteCode }
    context.locale = locale
    context.settings = {
      travelOfficeAddress: 'Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội',
      wingsGroupV3: {
        enabled: true,
        legalIdentity: { travelOffice: 'Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội' },
      },
    }
    const { container } = render(await Footer())
    expect(container.textContent).toContain('Số 1 Phạm Huy Thông, Giảng Võ, Hà Nội')
    expect(container.textContent).not.toMatch(/12th Floor|Tầng 12|Ngoc Khanh Plaza|Ngọc Khánh Plaza/)
    expect(container.textContent).toMatch(locale === 'en' ? /office/i : /Trụ sở chính/)
  })

  it('shows one current WingsGo call and omits repeated channels and theme selector', async () => {
    const { container } = render(await Footer())
    const numbers = Array.from(container.querySelectorAll('a[href^="tel:"]'), (link) => link.getAttribute('href'))
    expect(numbers).toEqual(['tel:0948786775'])
    expect(container.querySelector('a[href*="zalo.me"]')).toBeNull()
    expect(container.querySelector('[data-testid="theme-selector"]')).toBeNull()
    expect(container.textContent).not.toContain('Nhận tư vấn Tour')
  })

  it.each(['vi', 'en'])('keeps one CMS phone/email and navigation for WingsGo %s', async (locale) => {
    context.locale = locale
    context.settings = {
      supportPhone: '0948786775',
      supportEmail: 'info@wingsgroup.vn',
      salesEmail: 'sales@wingsgroup.vn',
      additionalHotlines: [
        { phoneNumber: '0915250101' },
        { phoneNumber: '0915260101' },
      ],
      footerNavItems: [
        { link: { type: 'custom', url: '/thi-truong', label: 'Markets' } },
        { link: { type: 'custom', url: 'https://zalo.me/4142059657526524531', label: 'Zalo' } },
      ],
    }
    const { container } = render(await Footer())
    expect(Array.from(container.querySelectorAll('a[href^="tel:"]'), link => link.getAttribute('href')))
      .toEqual(['tel:0948786775'])
    expect(Array.from(container.querySelectorAll('a[href^="mailto:"]'), link => link.getAttribute('href')))
      .toEqual(['mailto:info@wingsgroup.vn'])
    expect(container.querySelector('a[href^="tel:"]')?.textContent)
      .toContain(`${locale === 'en' ? 'Call now' : 'Gọi ngay'}: 0948 786 775`)
    expect(container.querySelector('a[href="/thi-truong"]')).toBeTruthy()
    expect(container.querySelector('a[href*="zalo.me"]')).toBeNull()
    expect(container.querySelector('[data-testid="theme-selector"]')).toBeNull()
    expect(container.textContent).not.toContain('0915 250 101')
    expect(container.textContent).not.toContain('0915 260 101')
    expect(container.textContent).toContain(locale === 'en' ? 'Head office' : 'Trụ sở chính')
  })

  it('uses one sales email for WingsGo when support email is cleared', async () => {
    context.settings = { supportPhone: '0948786775', supportEmail: '', salesEmail: 'sales@wingsgroup.vn' }
    const { container } = render(await Footer())
    expect(container.querySelectorAll('a[href^="mailto:"]')).toHaveLength(1)
    expect(container.querySelector('a[href="mailto:sales@wingsgroup.vn"]')).toBeTruthy()
  })

  it('uses a custom main and keeps deleted supplementary numbers absent', async () => {
    context.settings = { supportPhone: '0919000000', additionalHotlines: [] }
    const { container } = render(await Footer())
    expect(new Set(Array.from(container.querySelectorAll('a[href^="tel:"]'), (link) => link.getAttribute('href'))))
      .toEqual(new Set(['tel:0919000000']))
    expect(container.textContent).not.toContain('0915 250 101')
  })

  it.each(['wings-group'])('does not inject WingsGo defaults into %s', async (siteCode) => {
    context.site = { code: siteCode }
    context.settings = { supportPhone: '+33 1 23 45 67 89' }
    const { container } = render(await Footer())
    expect(new Set(Array.from(container.querySelectorAll('a[href^="tel:"]'), (link) => link.getAttribute('href'))))
      .toEqual(new Set(['tel:+33123456789']))
    expect(container.textContent).not.toContain('0915 250 101')
  })

  describe('WingsGroup V3 Surface footer consolidation', () => {
    it('renders exactly 1 primary hotline and 1 supportEmail on V3 surface (VI), omitting secondary hotlines, Zalo OA, and 24/7 consultation CTA', async () => {
      context.site = { code: 'wings-group' }
      context.locale = 'vi'
      context.publicPathname = '/'
      context.settings = {
        wingsGroupV3: { enabled: true },
        supportPhone: '0948786775',
        additionalHotlines: [
          { phoneNumber: '0915250101', label: 'Tư vấn tour', id: 'hotline-1' },
          { phoneNumber: '0915260101', label: 'Hỗ trợ dịch vụ', id: 'hotline-2' },
        ],
        supportEmail: 'contact@wingsgroup.vn',
        salesEmail: 'sales@wingsgroup.vn',
      }

      const { container } = render(await Footer())

      // 1. Exactly 1 primary hotline
      const telLinks = Array.from(container.querySelectorAll('a[href^="tel:"]'), (l) => l.getAttribute('href'))
      expect(telLinks).toEqual(['tel:0948786775'])
      expect(container.textContent).toContain('0948 786 775')
      expect(container.textContent).not.toContain('0915 250 101')
      expect(container.textContent).not.toContain('0915 260 101')

      // 2. Exactly 1 email (supportEmail prioritized)
      const mailLinks = Array.from(container.querySelectorAll('a[href^="mailto:"]'), (l) => l.getAttribute('href'))
      expect(mailLinks).toEqual(['mailto:contact@wingsgroup.vn'])
      expect(container.querySelector('a[href="mailto:sales@wingsgroup.vn"]')).toBeNull()

      // 3. No Zalo OA link in footer
      expect(container.querySelector('a[href*="zalo.me"]')).toBeNull()

      // 4. No 24/7 consultation CTA
      expect(container.querySelector('[data-wingsgroup-consultation-trigger]')).toBeNull()
      expect(container.textContent).not.toContain('LIÊN HỆ TƯ VẤN 24/7')

      // 5. Preserves legal identity & privacy policy
      expect(container.querySelector('a[href="/chinh-sach-bao-mat"]')).toBeTruthy()
      expect(container.textContent).toContain('Trụ sở chính')
    })

    it('renders exactly 1 primary hotline and 1 supportEmail on V3 surface (EN), omitting secondary hotlines, Zalo OA, and 24/7 consultation CTA', async () => {
      context.site = { code: 'wings-group' }
      context.locale = 'en'
      context.publicPathname = '/ve-wingsgroup'
      context.settings = {
        wingsGroupV3: { enabled: true },
        supportPhone: '0948786775',
        additionalHotlines: [
          { phoneNumber: '0915250101', label: 'Tour consultation', id: 'hotline-1' },
          { phoneNumber: '0915260101', label: 'Travel support', id: 'hotline-2' },
        ],
        supportEmail: 'contact@wingsgroup.vn',
      }

      const { container } = render(await Footer())

      // 1. Exactly 1 primary hotline
      const telLinks = Array.from(container.querySelectorAll('a[href^="tel:"]'), (l) => l.getAttribute('href'))
      expect(telLinks).toEqual(['tel:0948786775'])
      expect(container.textContent).not.toContain('0915 250 101')

      // 2. Exactly 1 email
      const mailLinks = Array.from(container.querySelectorAll('a[href^="mailto:"]'), (l) => l.getAttribute('href'))
      expect(mailLinks).toEqual(['mailto:contact@wingsgroup.vn'])

      // 3. No Zalo & No CTA
      expect(container.querySelector('a[href*="zalo.me"]')).toBeNull()
      expect(container.querySelector('[data-wingsgroup-consultation-trigger]')).toBeNull()
      expect(container.textContent).not.toContain('24/7 CONSULTATION')

      // 4. Preserves English privacy policy & legal address
      expect(container.textContent).toContain('Customer Privacy Policy')
      expect(container.textContent).toContain('Head Office')
    })

    it('falls back to salesEmail on V3 when supportEmail is empty', async () => {
      context.site = { code: 'wings-group' }
      context.publicPathname = '/'
      context.settings = {
        wingsGroupV3: { enabled: true },
        supportPhone: '0948786775',
        salesEmail: 'sales@wingsgroup.vn',
      }

      const { container } = render(await Footer())

      const mailLinks = Array.from(container.querySelectorAll('a[href^="mailto:"]'), (l) => l.getAttribute('href'))
      expect(mailLinks).toEqual(['mailto:sales@wingsgroup.vn'])
    })

    it('does not insert hardcoded fallbacks when CMS hotlines or emails are empty on V3', async () => {
      context.site = { code: 'wings-group' }
      context.publicPathname = '/'
      context.settings = {
        wingsGroupV3: { enabled: true },
        supportPhone: '',
        additionalHotlines: [],
      }

      const { container } = render(await Footer())

      // No phone link
      expect(container.querySelector('a[href^="tel:"]')).toBeNull()
      // No email link
      expect(container.querySelector('a[href^="mailto:"]')).toBeNull()
      // No empty contacts container
      expect(container.querySelector('.site-footer__contacts')).toBeNull()
      // No hardcoded numbers
      expect(container.textContent).not.toContain('0912')
      expect(container.textContent).not.toContain('0948')
    })

    it('omits tel link when supportPhone is invalid on V3, rendering only valid email without raw fallback', async () => {
      context.site = { code: 'wings-group' }
      context.publicPathname = '/'
      context.settings = {
        wingsGroupV3: { enabled: true },
        supportPhone: 'invalid-phone-abc',
        additionalHotlines: [],
        supportEmail: 'contact@wingsgroup.vn',
      }

      const { container } = render(await Footer())

      // Exactly 0 tel links (no invalid raw phone link generated)
      expect(container.querySelector('a[href^="tel:"]')).toBeNull()
      expect(container.textContent).not.toContain('invalid-phone')

      // Exactly 1 email link
      const mailLinks = Array.from(container.querySelectorAll('a[href^="mailto:"]'), (l) => l.getAttribute('href'))
      expect(mailLinks).toEqual(['mailto:contact@wingsgroup.vn'])
    })

    it('preserves multi-hotline and Zalo behavior for WingsGroup when V3 is disabled', async () => {
      context.site = { code: 'wings-group' }
      context.publicPathname = '/'
      context.settings = {
        wingsGroupV3: { enabled: false },
        supportPhone: '0948786775',
        additionalHotlines: [
          { phoneNumber: '0915250101', label: 'Tư vấn tour', id: 'hotline-1' },
        ],
        supportEmail: 'contact@wingsgroup.vn',
        salesEmail: 'sales@wingsgroup.vn',
      }

      const { container } = render(await Footer())

      // Renders both hotlines
      const telLinks = Array.from(container.querySelectorAll('a[href^="tel:"]'), (l) => l.getAttribute('href'))
      expect(new Set(telLinks)).toEqual(new Set(['tel:0948786775', 'tel:0915250101']))

      // Renders both emails
      expect(container.querySelector('a[href="mailto:contact@wingsgroup.vn"]')).toBeTruthy()
      expect(container.querySelector('a[href="mailto:sales@wingsgroup.vn"]')).toBeTruthy()

      // Renders Zalo
      expect(container.querySelector('a[href*="zalo.me"]')).toBeTruthy()
    })

    it('preserves footer behavior for WingSide tenant', async () => {
      context.site = { code: 'wing-side' }
      context.settings = {
        supportPhone: '+84912345678',
        supportEmail: 'support@wingside.com',
      }

      const { container } = render(await Footer())

      expect(container.querySelector('[data-testid="wingsside-hifi-footer"]')).toBeTruthy()
      for (const digits of ['84915250101', '84915260101']) {
        expect(container.querySelector(`a[href="tel:+${digits}"]`)).toBeTruthy()
        expect(container.querySelector(`a[href="https://wa.me/${digits}"]`)).toBeTruthy()
      }
      expect(container.querySelector('a[href="mailto:support@wingside.com"]')).toBeTruthy()
    })
  })
})
