import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ site: vi.fn(), payload: { find: vi.fn() } }))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: async () => mocks.payload }))
vi.mock('@/utilities/siteContext', () => ({ getCurrentSite: mocks.site }))
vi.mock('@/utilities/getSiteSettings', () => ({
  getCurrentSiteSettings: async () => ({ siteName: 'WingsGo', seo: { canonicalDomain: 'https://wingsgo.vn' } }),
}))
vi.mock('next-sitemap', () => ({
  getServerSideSitemap: (entries: unknown[]) => new Response(JSON.stringify(entries)),
}))

import { getWingsGoVietnameseFallbackPath } from '@/utilities/wingsGoLocalePolicy'
import { isRuntimeResolvablePage } from '@/utilities/pageRuntimeResolvable'
import { queryPublishedPageLocalesByExactPath } from '@/utilities/pageLocaleInventory'
import { generateMeta } from '@/utilities/generateMeta'
import { GET as pagesSitemap } from '@/app/(frontend)/(sitemaps)/pages-sitemap.xml/route'
import { GET as postsSitemap } from '@/app/(frontend)/(sitemaps)/posts-sitemap.xml/route'

const canonicalPaths = [
  '/', '/campaign', '/campaign/he-2026-han-quoc', '/campaign/he-2026-nhat-ban',
  '/campaign/trung-quoc-gia-ro', '/gioi-thieu', '/lich-khoi-hanh', '/lien-he',
  '/posts', '/posts/cach-doc-lich-khoi-hanh-va-gia', '/posts/campaign-mua-he-dan-khach-di-dau',
  '/thi-truong', '/thi-truong/han-quoc', '/thi-truong/nhat-ban', '/thi-truong/trung-quoc', '/tour',
]

describe('US086 fixed WingsGo English publication policy', () => {
  beforeEach(() => {
    mocks.site.mockResolvedValue({ code: 'wings-go', id: 2, defaultLocale: 'vi', supportedLocales: ['vi', 'en'], primaryDomain: 'wingsgo.vn' })
    mocks.payload.find.mockReset()
  })

  it.each(canonicalPaths)('maps only the audited canonical path %s to matching VI', (path) => {
    expect(getWingsGoVietnameseFallbackPath(path)).toBe(path)
  })

  it.each([
    ['/about', '/gioi-thieu'], ['/contact', '/lien-he'], ['/departures', '/lich-khoi-hanh'],
    ['/markets', '/thi-truong'], ['/markets/china', '/thi-truong/trung-quoc'],
    ['/markets/japan', '/thi-truong/nhat-ban'], ['/markets/korea', '/thi-truong/han-quoc'],
    ['/campaign/china-clear-pricing', '/campaign/trung-quoc-gia-ro'],
    ['/campaign/summer-2026-japan', '/campaign/he-2026-nhat-ban'],
    ['/campaign/summer-2026-korea', '/campaign/he-2026-han-quoc'],
  ])('maps verified alias %s', (path, target) => {
    expect(getWingsGoVietnameseFallbackPath(path)).toBe(target)
  })

  it.each(['/new-approved', '/tour/approved-tour', '/posts/new-approved', '/en/tour', '/wings-go/tour', '__proto__', '/tour?x=1'])('does not infer policy for %s', (path) => {
    expect(getWingsGoVietnameseFallbackPath(path)).toBeNull()
  })

  it('excludes audited EN from runtime inventory while retaining VI and other tenants', async () => {
    for (const path of canonicalPaths) {
      const args = { pathname: path, page: { title: 'Published content' }, siteCode: 'wings-go' }
      expect(await isRuntimeResolvablePage({ ...args, locale: 'en' })).toBe(false)
      expect(await isRuntimeResolvablePage({ ...args, locale: 'vi' })).toBe(true)
      expect(await isRuntimeResolvablePage({ ...args, siteCode: 'wings-plus', locale: 'en' })).toBe(true)
    }
  })

  it('keeps public hreflang inventory VI only without querying the rejected EN page', async () => {
    mocks.payload.find.mockResolvedValue({ docs: [{ title: 'VI page', pathname: '/lien-he' }] })
    expect(await queryPublishedPageLocalesByExactPath({ payload: mocks.payload as never, requestedPath: '/lien-he' })).toEqual(['vi'])
    expect(mocks.payload.find).toHaveBeenCalledTimes(1)
    expect(mocks.payload.find.mock.calls[0]![0].locale).toBe('vi')
    const meta = await generateMeta({ alternateLocales: ['vi', 'en'], doc: { title: 'Contact' }, locale: 'vi', path: '/lien-he' })
    expect(meta.alternates?.languages).toEqual({ vi: 'https://wingsgo.vn/lien-he', 'x-default': 'https://wingsgo.vn/lien-he' })
    const previewMeta = await generateMeta({ doc: { title: 'Exact English preview' }, locale: 'en', path: '/lien-he' })
    expect(previewMeta.alternates?.canonical).toBe('https://wingsgo.vn/en/lien-he')
  })

  it('omits audited EN page URLs and the virtual posts listing from the page sitemap', async () => {
    mocks.payload.find.mockImplementation(async ({ collection }: { collection: string }) => ({
      docs: collection === 'site-settings' ? [] : [
        { title: 'Home', pathname: '/' },
        { title: 'Campaign', pathname: '/campaign' },
        { title: 'New approved', pathname: '/new-approved' },
      ],
    }))
    const entries = await (await pagesSitemap(new Request('https://wingsgo.vn/pages-sitemap.xml'))).json()
    const urls = entries.map((entry: { loc: string }) => entry.loc)
    expect(urls).toContain('https://wingsgo.vn/posts')
    expect(urls).toContain('https://wingsgo.vn/campaign')
    expect(urls).toContain('https://wingsgo.vn/en/new-approved')
    expect(urls).not.toContain('https://wingsgo.vn/en')
    expect(urls).not.toContain('https://wingsgo.vn/en/posts')
    expect(urls).not.toContain('https://wingsgo.vn/en/campaign')
  })

  it('filters only the two audited EN post details and leaves their VI equivalents', async () => {
    mocks.payload.find.mockImplementation(async ({ collection }: { collection: string }) => ({
      docs: collection === 'site-settings' ? [] : [
        { slug: 'cach-doc-lich-khoi-hanh-va-gia' },
        { slug: 'campaign-mua-he-dan-khach-di-dau' },
        { slug: 'new-approved' },
      ],
    }))
    const entries = await (await postsSitemap(new Request('https://wingsgo.vn/posts-sitemap.xml'))).json()
    const urls = entries.map((entry: { loc: string }) => entry.loc)
    expect(urls).toHaveLength(4)
    expect(urls).toContain('https://wingsgo.vn/posts/cach-doc-lich-khoi-hanh-va-gia')
    expect(urls).toContain('https://wingsgo.vn/posts/campaign-mua-he-dan-khach-di-dau')
    expect(urls).toContain('https://wingsgo.vn/en/posts/new-approved')
  })
})
