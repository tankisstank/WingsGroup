import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ find: vi.fn(), problem: '' }))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: async () => ({ find: mocks.find }) }))
vi.mock('@/utilities/siteContext', () => ({ getCurrentSite: async () => ({
  code: 'wings-go', id: 2, defaultLocale: 'vi', primaryDomain: 'wingsgo.vn', supportedLocales: ['vi', 'en'],
}) }))
vi.mock('next-sitemap', () => ({ getServerSideSitemap: async (entries: unknown[]) => Response.json(entries) }))

import { GET } from '@/app/(frontend)/(sitemaps)/pages-sitemap.xml/route'

describe('WingsGo tour sitemap publication boundary', () => {
  beforeEach(() => {
    mocks.problem = ''
    mocks.find.mockReset()
    mocks.find.mockImplementation(async ({ collection, locale }) => {
      if (collection === 'site-settings') return { docs: [] }
      if (collection === 'redirects') return { docs: mocks.problem === 'redirect' ? [{ from: '/tour/rejected' }] : [] }
      const rejected = { id: 102, site: 2, slug: 'rejected', wrapperPage: 202, title: 'Translated product', _status: 'published' }
      if (mocks.problem === 'draft') rejected._status = 'draft'
      if (mocks.problem === 'wrong wrapper') rejected.wrapperPage = 999
      if (mocks.problem === 'other tenant') rejected.site = 9
      if (mocks.problem === 'untranslated' && locale === 'en') rejected.title = ''
      if (collection === 'tour-products') return { docs: [
        { id: 101, site: 2, slug: 'live', wrapperPage: 201, title: 'Live product', _status: 'published' },
        ...(mocks.problem === 'missing' ? [] : [rejected]),
      ] }
      const rejectedPage = { id: 202, pathname: '/tour/rejected', title: 'Rendered wrapper' }
      if (mocks.problem === 'empty wrapper' && locale === 'en') rejectedPage.title = 'Page'
      return { docs: [
        { id: 201, pathname: '/tour/live', title: 'Rendered live wrapper' },
        rejectedPage,
        ...(mocks.problem === 'duplicate wrapper' ? [{ ...rejectedPage, id: 203 }] : []),
      ] }
    })
  })

  it.each(['missing', 'draft', 'wrong wrapper', 'other tenant', 'redirect', 'duplicate wrapper'])
    ('omits %s tour identities in both locales', async (problem) => {
      mocks.problem = problem
      const response = await GET(new Request('https://wingsgo.vn/pages-sitemap.xml'))
      expect(response.status).toBe(200)
      const entries = await response.json() as { loc: string }[]
      expect(entries.filter(({ loc }) => loc.includes('/tour/')).map(({ loc }) => loc)).toEqual([
        'https://wingsgo.vn/tour/live', 'https://wingsgo.vn/en/tour/live',
      ])
    })

  it.each(['untranslated', 'empty wrapper'])('omits EN for %s content while preserving VI', async (problem) => {
    mocks.problem = problem
    const entries = await (await GET(new Request('https://wingsgo.vn/pages-sitemap.xml'))).json() as { loc: string }[]
    expect(entries.some(({ loc }) => loc === 'https://wingsgo.vn/tour/rejected')).toBe(true)
    expect(entries.some(({ loc }) => loc === 'https://wingsgo.vn/en/tour/rejected')).toBe(false)
    const productQueries = mocks.find.mock.calls.map(([query]) => query).filter((query) => query.collection === 'tour-products')
    expect(productQueries).toHaveLength(2)
    for (const query of productQueries) expect(query).toMatchObject({
      limit: 1000, draft: false, fallbackLocale: false, overrideAccess: false,
      where: { and: [{ site: { equals: 2 } }, { _status: { equals: 'published' } }] },
    })
  })

  it('returns unavailable rather than advertising a truncated tour inventory', async () => {
    mocks.find.mockImplementation(async ({ collection }) => ({ docs: collection === 'pages'
      ? Array.from({ length: 1000 }, (_, index) => ({ id: index, pathname: `/tour/${index}`, title: 'Published' }))
      : [] }))
    expect((await GET(new Request('https://wingsgo.vn/pages-sitemap.xml'))).status).toBe(503)
  })
})
