import { describe, expect, it } from 'vitest'

import { buildPageBreadcrumbItems } from '@/utilities/breadcrumbs'
import { buildBreadcrumbListJSONLD } from '@/utilities/structuredData'

describe.each(['vi', 'en'] as const)('US096 ancestor identity in %s', (locale) => {
  const prefix = locale === 'en' ? '/en' : ''

  it('projects the retained home ancestor without changing literal Home or public current page', () => {
    const items = buildPageBreadcrumbItems({
      defaultLocale: 'vi',
      locale,
      siteCode: 'wings-go',
      page: {
        pathname: '/gioi-thieu',
        title: 'Current introduction',
        parentPage: { pathname: '/', title: 'Original home' },
      },
    })
    expect(items).toEqual([
      { label: locale === 'en' ? 'Home' : 'Trang chủ', path: prefix || '/' },
      { label: 'Original home', path: `${prefix}/ve-wingsgo` },
      { label: 'Current introduction', path: `${prefix}/gioi-thieu` },
    ])
    const json = JSON.stringify(buildBreadcrumbListJSONLD(
      items.map((item) => ({ name: item.label, path: item.path })),
      null,
      { canonicalOrigin: 'https://wingsgo.vn' },
    ))
    expect(json).toContain(`https://wingsgo.vn${prefix}/ve-wingsgo`)
  })

  it('projects ancestors recursively before locale prefixing, not the already-public current root', () => {
    const items = buildPageBreadcrumbItems({
      defaultLocale: 'vi', locale, siteCode: 'wings-go',
      page: {
        pathname: '/', title: 'Current catalog',
        parentPage: {
          pathname: '/gioi-thieu', title: 'Existing introduction',
          parentPage: { pathname: '/', title: 'Original home' },
        },
      },
    })
    expect(items.find((item) => item.label === 'Original home')?.path).toBe(`${prefix}/ve-wingsgo`)
    expect(items.find((item) => item.label === 'Existing introduction')?.path).toBe(`${prefix}/gioi-thieu`)
    expect(items.filter((item) => item.path.includes('ve-wingsgo'))).toHaveLength(1)
    expect(items.find((item) => item.label === 'Current catalog')?.path).toBe(locale === 'en' ? '/en' : undefined)
  })

  it('maps the catalog ancestor to public root and keeps tour detail identity', () => {
    const items = buildPageBreadcrumbItems({
      defaultLocale: 'vi', locale, siteCode: 'wings-go',
      page: {
        pathname: '/tour/japan', title: 'Japan',
        parentPage: { pathname: '/tour', title: 'Catalog' },
      },
    })
    expect(items.some((item) => item.path === `${prefix}/tour`)).toBe(false)
    expect(items.at(-1)).toEqual({ label: 'Japan', path: `${prefix}/tour/japan` })
  })

  it('preserves another tenant and optional-context callers', () => {
    const page = {
      pathname: '/tour/japan', title: 'Japan',
      parentPage: { pathname: '/tour', title: 'Group catalog' },
    }
    for (const siteCode of ['wings-group', undefined]) {
      const items = buildPageBreadcrumbItems({ defaultLocale: 'vi', locale, page, siteCode })
      expect(items.find((item) => item.label === 'Group catalog')?.path).toBe(`${prefix}/tour`)
      expect(items.at(-1)?.path).toBe(`${prefix}/tour/japan`)
    }
  })
})
