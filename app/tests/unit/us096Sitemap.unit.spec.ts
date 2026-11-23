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
    mocks.find.mockImplementation(async ({ collection }: { collection: string }) => {
      if (collection === 'pages') {
        return {
          docs: [
            { id: 221, pathname: '/', title: 'Original home', site: 2, _status: 'published' },
            { id: 208, pathname: '/tour', title: 'Catalog', site: 2, _status: 'published' },
            { id: 204, pathname: '/gioi-thieu', title: 'Existing introduction', site: 2, _status: 'published' },
            { id: 209, pathname: '/tour/korea', title: 'Tour detail', site: 2, _status: 'published' },
          ],
        }
      }
      if (collection === 'tour-products') {
        return {
          docs: [
            {
              id: 301,
              slug: 'korea',
              title: 'Korea Autumn Tour',
              site: 2,
              wrapperPage: 209,
              _status: 'published',
            },
          ],
        }
      }
      return { docs: [] }
    })
  })

  it('emits catalog root and preserved introduction once for each existing locale', async () => {
    const response = await GET(new Request('https://wingsgo.vn/pages-sitemap.xml'))
    const entries = await response.json() as { loc: string }[]
    const urls = entries.map(({ loc }) => loc)

    // Emits projected public routes and detail route for default VI
    expect(urls.filter((url) => url === 'https://wingsgo.vn')).toHaveLength(1)
    expect(urls).toContain('https://wingsgo.vn/ve-wingsgo')
    expect(urls).toContain('https://wingsgo.vn/gioi-thieu')
    expect(urls).toContain('https://wingsgo.vn/tour/korea')
    expect(urls).not.toContain('https://wingsgo.vn/tour')

    // Tour detail route with matching published product is emitted for English
    expect(urls).toContain('https://wingsgo.vn/en/tour/korea')
    // Policy-suppressed Vietnamese fallbacks are not emitted for English
    expect(urls).not.toContain('https://wingsgo.vn/en/ve-wingsgo')
    expect(urls).not.toContain('https://wingsgo.vn/en/gioi-thieu')
    expect(urls).not.toContain('https://wingsgo.vn/en/tour')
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
