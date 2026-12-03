import { describe, expect, it, vi } from 'vitest'
import { syncPagePathname } from '@/collections/Pages/hooks/syncPagePathname'
import type { Page } from '@/payload-types'

describe('syncPagePathname hook', () => {
  const mockReq = {
    payload: {
      findByID: vi.fn().mockImplementation(async ({ id }: { id: string | number }) => {
        if (id === 364) return { id: 364, pathname: '/tour', slug: 'tours' }
        if (id === 100) return { id: 100, pathname: '/destinations', slug: 'destinations' }
        return null
      }),
    },
  } as any

  it('recalculates pathname when slug is updated on an existing page even if form submits old pathname', async () => {
    const originalDoc = {
      id: 398,
      slug: 'minh-muon-hoi-tour-osaka-kobe-kyoto-nu',
      parentPage: 364,
      pathname: '/tour/minh-muon-hoi-tour-osaka-kobe-kyoto-nu',
    } as unknown as Page

    const data = {
      slug: 'luxury-halong-bay-sapa-adventure-5-days',
      parentPage: 364,
      pathname: '/tour/minh-muon-hoi-tour-osaka-kobe-kyoto-nu', // stale pathname submitted by admin form
    } as unknown as Page

    const result = await (syncPagePathname as any)({
      data,
      originalDoc,
      req: mockReq,
    })

    expect(result.pathname).toBe('/tour/luxury-halong-bay-sapa-adventure-5-days')
    expect(result.slug).toBe('luxury-halong-bay-sapa-adventure-5-days')
  })

  it('recalculates pathname when parentPage is updated on an existing page', async () => {
    const originalDoc = {
      id: 398,
      slug: 'luxury-halong-bay-sapa-adventure-5-days',
      parentPage: null,
      pathname: '/luxury-halong-bay-sapa-adventure-5-days',
    } as unknown as Page

    const data = {
      slug: 'luxury-halong-bay-sapa-adventure-5-days',
      parentPage: 364,
      pathname: '/luxury-halong-bay-sapa-adventure-5-days',
    } as unknown as Page

    const result = await (syncPagePathname as any)({
      data,
      originalDoc,
      req: mockReq,
    })

    expect(result.pathname).toBe('/tour/luxury-halong-bay-sapa-adventure-5-days')
  })

  it('preserves existing custom pathname when neither slug nor parentPage changed', async () => {
    const originalDoc = {
      id: 268,
      slug: 'wings-pass-bang-gia',
      pathname: '/bang-gia',
    } as unknown as Page

    const data = {
      title: 'Bang gia cap nhat',
      slug: 'wings-pass-bang-gia',
      pathname: '/bang-gia',
    } as unknown as Page

    const result = await (syncPagePathname as any)({
      data,
      originalDoc,
      req: mockReq,
    })

    expect(result.pathname).toBe('/bang-gia')
  })

  it.each([{}, { pathname: '/tour/ha-long' }])('keeps the public URL of a legacy wrapper on a content PATCH', async (fields) => {
    const result = await (syncPagePathname as any)({
      originalDoc: { slug: 'wings-side-ha-long', pathname: '/tour/ha-long', parentPage: 364 },
      data: { title: 'Ha Long Bay', ...fields },
      req: mockReq,
    })
    expect(result.pathname).toBe('/tour/ha-long')
  })

  it('preserves the explicit seed pathname when Payload supplies an empty originalDoc on create', async () => {
    const data = {
      slug: 'wings-pass-bang-gia',
      pathname: '/bang-gia',
    } as unknown as Page

    const result = await (syncPagePathname as any)({
      data,
      operation: 'create',
      originalDoc: {},
      req: mockReq,
    })

    expect(result.pathname).toBe('/bang-gia')
  })
})
