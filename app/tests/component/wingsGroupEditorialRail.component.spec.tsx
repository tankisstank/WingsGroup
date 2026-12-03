import { cleanup, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const payloadMock = vi.hoisted(() => ({
  find: vi.fn(async (_query: unknown) => ({ docs: [] as unknown[] })),
}))

vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('payload', () => ({ getPayload: vi.fn(async () => payloadMock) }))
vi.mock('@/utilities/siteContext', () => ({
  appendSiteWhere: vi.fn(async () => ({})),
  getCurrentSite: vi.fn(async () => ({ code: 'wings-group', id: 1 })),
}))
vi.mock('@/components/Media', () => ({
  Media: () => <div data-testid="editorial-media" />,
}))
vi.mock('@/components/SiteLink', () => ({
  SiteLink: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))

import { WingsGroupEditorialRail } from '@/components/WingsGroupV3/EditorialRail'

afterEach(cleanup)

const fallbackSlugs = [
  'giay-phep-lu-hanh-va-cac-tin-hieu-trust-khi-chon-cong-ty-du-lich',
  'cach-chon-dung-line-outbound-cho-han-nhat-trung',
  'xu-huong-du-lich-cao-cap-va-private-journey-2026',
]

const publishedPost = (slug: string, site = 1, status = 'published') => ({
  id: slug,
  slug,
  site,
  _status: status,
  title: slug,
  content: { root: { children: [] } },
})

const fallbackBlock = {
  blockType: 'archive',
  limit: 3,
  locale: 'vi',
  populateBy: 'collection',
  relationTo: 'posts',
}

describe('WingsGroup English editorial rail', () => {
  beforeEach(() => {
    payloadMock.find.mockReset()
    payloadMock.find.mockResolvedValue({ docs: [] })
  })

  it('uses one shallow guarded fallback query for the production limit-4 archive and links all VI cards', async () => {
    payloadMock.find.mockResolvedValue({ docs: fallbackSlugs.map((slug) => publishedPost(slug)) })
    render(await WingsGroupEditorialRail({ ...fallbackBlock, limit: 4 } as never))
    expect(screen.getAllByRole('link', { name: 'Đọc bài viết' }).map((link) => link.getAttribute('href')))
      .toEqual(fallbackSlugs.map((slug) => `/tin-tuc/${slug}`))
    expect(payloadMock.find).toHaveBeenCalledTimes(1)
    expect(payloadMock.find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'posts',
      depth: 0,
      draft: false,
      fallbackLocale: false,
      limit: 3,
      locale: 'vi',
    }))
    expect(payloadMock.find.mock.calls[0]?.[0]).toHaveProperty('select', {
      _status: true,
      content: true,
      site: true,
      slug: true,
      title: true,
    })
  })

  it.each([
    ['missing', []],
    ['draft', fallbackSlugs.map((slug) => publishedPost(slug, 1, 'draft'))],
    ['foreign-tenant', fallbackSlugs.map((slug) => publishedPost(slug, 99))],
    ['empty-title', fallbackSlugs.map((slug) => ({ ...publishedPost(slug), title: '   ' }))],
    ['missing-content', fallbackSlugs.map((slug) => ({ ...publishedPost(slug), content: undefined }))],
  ])('does not link %s fallback articles in the limit-4 archive', async (_reason, docs) => {
    payloadMock.find.mockResolvedValue({ docs })
    render(await WingsGroupEditorialRail({ ...fallbackBlock, limit: 4 } as never))
    expect(screen.queryByRole('link', { name: 'Đọc bài viết' })).toBeNull()
    expect(screen.getAllByText('Đang cập nhật')).toHaveLength(3)
  })

  it('renders three valid primary articles with depth 3 and no fallback select or query', async () => {
    const posts = fallbackSlugs.map((slug, index) => ({
      ...publishedPost(slug),
      title: `Primary article ${index + 1}`,
      publishedAt: '2026-08-23T00:00:00.000Z',
      populatedAuthors: [{ name: 'WingsGroup editor' }],
      categories: [{ site: 1, title: 'Travel' }],
      heroImage: {
        site: 1,
        alt: 'Editorial image',
        url: '/media/editorial.webp',
        governance: { usageScope: 'editorial-service' },
      },
    }))
    payloadMock.find.mockResolvedValue({ docs: posts })
    render(await WingsGroupEditorialRail(fallbackBlock as never))

    for (const post of posts) {
      expect(screen.getByRole('heading', { name: post.title })).toBeTruthy()
    }
    expect(screen.getAllByRole('link', { name: 'Đọc bài viết' }).map((link) => link.getAttribute('href')))
      .toEqual(fallbackSlugs.map((slug) => `/tin-tuc/${slug}`))
    expect(screen.queryByText('Đang cập nhật')).toBeNull()
    expect(payloadMock.find).toHaveBeenCalledTimes(1)
    expect(payloadMock.find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'posts',
      depth: 3,
      draft: false,
      fallbackLocale: false,
      locale: 'vi',
    }))
    expect(payloadMock.find.mock.calls[0]?.[0]).not.toHaveProperty('select')
  })

  it('keeps the available VI target when another fallback article is unavailable', async () => {
    payloadMock.find.mockResolvedValue({ docs: [publishedPost(fallbackSlugs[1]!)] })
    render(await WingsGroupEditorialRail(fallbackBlock as never))
    expect(screen.getByRole('link', { name: 'Đọc bài viết' }).getAttribute('href'))
      .toBe(`/tin-tuc/${fallbackSlugs[1]}`)
    expect(screen.getAllByText('Đang cập nhật')).toHaveLength(2)
  })

  it('uses the customer-facing WingsGroup source label in the guarded fallback rail', async () => {
    render(
      await WingsGroupEditorialRail({
        blockType: 'archive',
        limit: 3,
        locale: 'en',
        populateBy: 'collection',
        relationTo: 'posts',
      } as never),
    )

    expect(screen.getAllByText('WingsGroup')).toHaveLength(3)
    expect(screen.queryByText('WingsGroup v3')).toBeNull()
    expect(screen.getAllByRole('link', { name: 'Read story' })).toHaveLength(3)
  })
})
