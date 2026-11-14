import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ find: vi.fn(), getCurrentSite: vi.fn() }))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: async () => ({ find: mocks.find }) }))
vi.mock('@/utilities/siteContext', () => ({ getCurrentSite: mocks.getCurrentSite }))
vi.mock('next-sitemap', () => ({ getServerSideSitemap: (entries: unknown) => Response.json(entries) }))

import { GET } from '@/app/(frontend)/(sitemaps)/pages-sitemap.xml/route'

describe('US096 sitemap projects retained CMS identities', () => {
  beforeEach(() => {
    mocks.getCurrentSite.mockResolvedValue({
      id: 2, code: 'wings-go', primaryDomain: 'wingsgo.vn',
      defaultLocale: 'vi', supportedLocales: ['vi', 'en'],
    })
    mocks.find.mockReset()
    mocks.find.mockImplementation(async ({ collection }: { collection: string }) => ({
      docs: collection === 'pages' ? [
        { id: 221, pathname: '/', title: 'Original home' },
        { id: 208, pathname: '/tour', title: 'Catalog' },
        { id: 204, pathname: '/gioi-thieu', title: 'Existing introduction' },
        { id: 209, pathname: '/tour/korea', title: 'Tour detail' },
      ] : [],
    }))
  })

  it('emits catalog root and preserved introduction once for each existing locale', async () => {
    const response = await GET(new Request('https://wingsgo.vn/pages-sitemap.xml'))
    const entries = await response.json() as { loc: string }[]
    const urls = entries.map(({ loc }) => loc)
    for (const prefix of ['', '/en']) {
      expect(urls.filter((url) => url === `https://wingsgo.vn${prefix}`)).toHaveLength(1)
      expect(urls).toContain(`https://wingsgo.vn${prefix}/ve-wingsgo`)
      expect(urls).toContain(`https://wingsgo.vn${prefix}/gioi-thieu`)
      expect(urls).toContain(`https://wingsgo.vn${prefix}/tour/korea`)
      expect(urls).not.toContain(`https://wingsgo.vn${prefix}/tour`)
    }
  })

  it('keeps page lookup published, locale-exact and tenant-scoped', async () => {
    await GET(new Request('https://wingsgo.vn/pages-sitemap.xml'))
    const queries = mocks.find.mock.calls.map(([query]) => query).filter((query) => query.collection === 'pages')
    expect(queries.map((query) => query.locale)).toEqual(['vi', 'en'])
    for (const query of queries) {
      expect(query).toMatchObject({
        draft: false, fallbackLocale: false, overrideAccess: false,
        where: { and: [{ site: { equals: 2 } }, { _status: { equals: 'published' } }] },
      })
    }
  })
})
