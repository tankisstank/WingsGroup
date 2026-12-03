import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PayloadRequest } from 'payload'

import {
  validateWingSideTourPublication,
  validateWingSideWrapper,
  wingSidePairContext,
} from '@/collections/Tours/hooks/validateWingSideTourPublication'
import { validateWingSidePagePublication } from '@/collections/Pages/hooks/validateWingSidePagePublication'
import { syncPagePathname } from '@/collections/Pages/hooks/syncPagePathname'
import { contentCreateAccess } from '@/access/roles'
import { lockTourAuthoringOperation } from '@/tours/authoringLock'

type Doc = Record<string, any>
type Query = { and?: Query[]; [key: string]: any }

const matches = (document: Doc, where: Query): boolean => {
  if (where.and) return where.and.every((part) => matches(document, part))
  return Object.entries(where).every(([field, condition]) => {
    if ('equals' in condition) return document[field] === condition.equals
    if ('not_equals' in condition) return document[field] !== condition.not_equals
    throw new Error(`Unsupported test predicate: ${field}`)
  })
}

describe('WingSide direct publication guards', () => {
  let latest: Record<string, Doc[]>
  let live: Record<string, Doc[]>
  let req: PayloadRequest
  let denied: number[]
  const input = {
    tourID: 10,
    siteID: 3,
    pageID: 20,
    slug: 'ha-long',
    locale: 'en' as const,
    publishing: true,
    allowPathChange: false,
  }
  const page = () => latest.pages[0]
  const tour = () => latest['tour-products'][0]
  const localized = (document: Doc, locale: string) => ({
    ...document,
    title: document.title && typeof document.title === 'object'
      ? document.title[locale]
      : document.title,
  })
  const tourGuard = (data: Doc, original: Doc = localized(tour(), req.locale!)) =>
    validateWingSideTourPublication({ data, originalDoc: original, req } as any)
  const pageGuard = (data: Doc, original: Doc = localized(page(), req.locale!)) =>
    validateWingSidePagePublication({ data, originalDoc: original, req } as any)
  const createPage = async (changes: Doc = {}, originalDoc?: Doc) => {
    const args = {
      data: {
        site: 3, parentPage: 30, slug: 'ha-long', title: 'New wrapper',
        _status: 'draft', ...changes,
      },
      operation: 'create' as const,
      originalDoc,
      req,
    }
    const data = await syncPagePathname(args as any)
    return validateWingSidePagePublication({ ...args, data } as any)
  }

  beforeEach(() => {
    latest = {
      sites: [{ id: 3, code: 'wing-side' }, { id: 4, code: 'wings-go' }],
      pages: [
        {
          id: 20, site: 3, parentPage: 30, pathname: '/tour/ha-long',
          slug: 'wings-side-ha-long', title: { en: 'Ha Long', vi: 'Hạ Long' }, _status: 'published',
        },
        { id: 30, site: 3, pathname: '/tour', _status: 'draft' },
      ],
      'tour-products': [{
        id: 10, site: 3, wrapperPage: 20, slug: 'ha-long',
        title: { en: 'Ha Long Tour', vi: 'Tour Hạ Long' }, _status: 'published',
      }],
    }
    live = structuredClone(latest)
    denied = []
    req = {
      locale: 'en',
      user: { id: 1, role: 'editor', sites: [3] },
      context: {},
      transactionID: 'transaction-1',
      payload: {
        findByID: vi.fn(async (args) => {
          const documents = args.draft === false ? live : latest
          const document = documents[args.collection].find((entry) => entry.id === args.id)
          if (!document || (!args.overrideAccess && denied.includes(args.id))) {
            throw new Error('not accessible')
          }
          return localized(document, args.locale || req.locale!)
        }),
        find: vi.fn(async (args) => {
          const documents = args.draft ? latest : live
          return { docs: documents[args.collection]
            .filter((entry) => matches(entry, args.where))
            .filter((entry) => args.overrideAccess || !denied.includes(entry.id))
            .map((entry) => localized(entry, args.locale || req.locale!)) }
        }),
        update: vi.fn(),
        create: vi.fn(),
      },
    } as unknown as PayloadRequest
  })

  it('accepts an accessible published EN wrapper, legacy internal slug and draft hub', async () => {
    const result = await validateWingSideWrapper(req, input)
    expect(result.id).toBe(20)
    expect(result.slug).toBe('wings-side-ha-long')
    expect(req.payload.findByID).toHaveBeenCalledWith(expect.objectContaining({
      id: 20, draft: true, locale: 'en', fallbackLocale: false, overrideAccess: false, req,
    }))
    expect(req.payload.find).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'pages', draft: false, fallbackLocale: false, overrideAccess: false, req,
    }))
  })

  describe('authenticated normal Page creation', () => {
    it.each(['draft', 'published'])('rejects a new %s Page against a legacy-slug wrapper', async (_status) => {
      expect(page().slug).not.toBe('ha-long')
      await expect(createPage({ _status })).rejects.toMatchObject({
        status: 409,
        message: 'Đường dẫn này đã có Trang tour. Vui lòng dùng Trang hiện có hoặc chọn đường dẫn khác.',
        data: { code: 'wrapper_path_occupied', field: 'pathname' },
      })
    })

    it('rejects a draft-only wrapper even when its published route differs', async () => {
      page()._status = 'draft'
      live.pages[0].pathname = '/tour/old-route'
      await expect(createPage()).rejects.toMatchObject({
        status: 409, data: { code: 'wrapper_path_occupied' },
      })
    })

    it('rejects an occupied published route even after the latest draft moves away', async () => {
      page()._status = 'draft'
      page().pathname = '/tour/renamed-draft'
      await expect(createPage()).rejects.toMatchObject({
        status: 409, data: { code: 'wrapper_path_occupied' },
      })
      expect(req.payload.find).toHaveBeenCalledWith(expect.objectContaining({
        collection: 'pages', draft: false, overrideAccess: true, req,
        where: { and: [
          { site: { equals: 3 } },
          { pathname: { equals: '/tour/ha-long' } },
          { _status: { equals: 'published' } },
        ] },
      }))
    })

    it.each(['latest', 'live'])('does not expose an unreadable %s conflict', async (state) => {
      const documents = state === 'latest' ? latest : live
      if (state === 'live') latest.pages[0].pathname = '/tour/moved'
      documents.pages[0].title = 'Confidential title'
      denied = [20]
      const error = await createPage().catch((failure) => failure)
      expect(error).toMatchObject({ status: 409 })
      expect(error.data).toEqual({ code: 'wrapper_path_occupied', field: 'pathname' })
      expect(error.message).not.toContain('Confidential title')
      expect(req.payload.find).toHaveBeenCalledWith(expect.objectContaining({
        collection: 'pages', overrideAccess: true, depth: 0, select: {}, req,
      }))
    })

    it.each(['draft', 'published'])('allows the first draft wrapper for a saved, unlinked %s tour', async (_status) => {
      latest.pages = latest.pages.filter((entry) => entry.id !== 20)
      live.pages = live.pages.filter((entry) => entry.id !== 20)
      tour().wrapperPage = null
      tour()._status = _status
      live['tour-products'][0].wrapperPage = null
      live['tour-products'][0]._status = _status
      await expect(createPage()).resolves.toMatchObject({ pathname: '/tour/ha-long' })
      expect(vi.mocked(req.payload.find).mock.calls.every(([args]) => args.collection === 'pages')).toBe(true)
    })

    it('does not reserve an unpublished non-latest version', async () => {
      page().pathname = '/tour/other'
      live.pages[0]._status = 'draft'
      await expect(createPage()).resolves.toMatchObject({ pathname: '/tour/ha-long' })
    })

    it('allows matching paths on another site and matching slugs at another path', async () => {
      page().site = 4
      live.pages[0].site = 4
      latest.pages.push({ id: 99, site: 3, slug: 'ha-long', pathname: '/offers/ha-long' })
      await expect(createPage({ site: { id: 3 } })).resolves.toMatchObject({ pathname: '/tour/ha-long' })
    })

    it.each([
      { pathname: '/offers/ha-long' },
      { pathname: '/tour' },
      { pathname: '/tourism/ha-long' },
      { site: 4 },
    ])('leaves unrelated draft Page creation alone: %j', async (changes) => {
      await expect(createPage(changes)).resolves.toMatchObject(changes)
      expect(req.payload.find).not.toHaveBeenCalled()
    })

    it('checks site access before a privileged collision lookup', async () => {
      denied = [3]
      await expect(createPage()).rejects.toThrow('not accessible')
      expect(req.payload.find).not.toHaveBeenCalled()
      expect(req.payload.findByID).toHaveBeenCalledWith(expect.objectContaining({
        collection: 'sites', id: 3, overrideAccess: false, req,
      }))
    })

    it('does not exclude the source Page when duplicating it', async () => {
      await expect(createPage({}, localized(page(), 'en'))).rejects.toMatchObject({
        status: 409, data: { code: 'wrapper_path_occupied' },
      })
    })

    it('preserves draft edits and repair of existing duplicates', async () => {
      latest['tour-products'] = []
      live['tour-products'] = []
      latest.pages.push({ ...page(), id: 99, _status: 'draft' })
      for (const data of [
        { _status: 'draft', title: 'Repair in progress' },
        { _status: 'draft', pathname: '/tour/repaired' },
      ]) {
        await expect(validateWingSidePagePublication({
          data, originalDoc: localized(page(), 'en'), operation: 'update', req,
        } as any)).resolves.toEqual(data)
      }
    })

    it('keeps trusted unauthenticated draft imports unchanged', async () => {
      req.user = null
      await expect(createPage()).resolves.toMatchObject({ pathname: '/tour/ha-long' })
      expect(req.payload.find).not.toHaveBeenCalled()
    })

    it('reads collisions after the existing authenticated create lock has resolved', async () => {
      latest.pages = latest.pages.filter((entry) => entry.id !== 20)
      live.pages = live.pages.filter((entry) => entry.id !== 20)
      let releaseLock!: () => void
      let notifyWaiting!: () => void
      const waiting = new Promise<void>((resolve) => { notifyWaiting = resolve })
      const heldLock = new Promise<void>((resolve) => { releaseLock = resolve })
      const execute = vi.fn().mockResolvedValueOnce({}).mockImplementationOnce(async () => {
        notifyWaiting()
        await heldLock
        return {}
      })
      req.payload.db = {
        packageName: '@payloadcms/db-postgres', execute,
        sessions: { 'transaction-1': { db: {} } },
      } as any
      const saving = (async () => {
        await lockTourAuthoringOperation({
          args: { data: { site: 3 } },
          collection: { slug: 'pages', access: { create: contentCreateAccess } },
          operation: 'create', overrideAccess: false, req,
        } as any)
        return createPage()
      })()
      await waiting
      expect(req.payload.find).not.toHaveBeenCalled()
      // Model a competing transaction's commit while this request waits for its site lock.
      latest.pages.push({ id: 99, site: 3, pathname: '/tour/ha-long', _status: 'draft' })
      releaseLock()
      await expect(saving).rejects.toMatchObject({
        status: 409, data: { code: 'wrapper_path_occupied' },
      })
      expect(execute).toHaveBeenCalledTimes(2)
      expect(req.payload.find).toHaveBeenCalledWith(expect.objectContaining({ req }))
    })
  })

  it('permits a missing wrapper on drafts, not on any direct publish', async () => {
    await expect(tourGuard({ _status: 'draft', wrapperPage: null })).resolves.toMatchObject({ wrapperPage: null })
    await expect(tourGuard({ _status: 'published', wrapperPage: null })).rejects.toThrow('Chọn Trang')
  })

  it('permits draft pages and repairable wrong paths only in draft validation', async () => {
    page()._status = 'draft'
    page().pathname = '/wrong'
    live.pages = live.pages.filter((entry) => entry.id !== 20)
    await expect(validateWingSideWrapper(req, {
      ...input, publishing: false, allowPathChange: true,
    })).resolves.toMatchObject({ _status: 'draft', pathname: '/wrong' })
    await expect(validateWingSideWrapper(req, input)).rejects.toThrow('Hãy xuất bản')
  })

  it.each(['API', 'bulk', 'scheduled'])('%s direct publication does not publish the Page', async () => {
    live.pages[0]._status = 'draft'
    await expect(tourGuard({ _status: 'published' })).rejects.toThrow('Hãy xuất bản')
    expect(req.payload.update).not.toHaveBeenCalled()
    expect(req.payload.create).not.toHaveBeenCalled()
  })

  it('checks the actual published Page even with trusted paired context', async () => {
    req.context = { [wingSidePairContext]: { tourID: 10, pageID: 20 } }
    live.pages[0]._status = 'draft'
    await expect(tourGuard({ _status: 'published' })).rejects.toThrow('Hãy xuất bản')
  })

  it.each(['latest', 'live'])('rejects a cross-site %s Page', async (state) => {
    const documents = state === 'latest' ? latest : live
    documents.pages[0].site = 4
    await expect(validateWingSideWrapper(req, input)).rejects.toThrow('cùng site')
  })

  it.each([{ site: 4 }, { pathname: '/destinations' }])('rejects the wrong hub %j', async (change) => {
    Object.assign(latest.pages[1], change)
    await expect(validateWingSideWrapper(req, input)).rejects.toThrow('Trang cha')
  })

  it('requires the same parent in latest and public Page versions', async () => {
    latest.pages.push({ id: 31, site: 3, pathname: '/tour' })
    latest.pages[0].parentPage = 31
    await expect(validateWingSideWrapper(req, input)).rejects.toThrow('cùng trang cha')
  })

  it('validates relations even when saving a draft', async () => {
    page().site = 4
    await expect(tourGuard({ _status: 'draft' })).rejects.toThrow('cùng site')
  })

  it.each(['latest', 'live'])('detects another owner in %s, including inaccessible records', async (state) => {
    const documents = state === 'latest' ? latest : live
    documents['tour-products'].push({ ...tour(), id: 99 })
    denied = [99]
    await expect(validateWingSideWrapper(req, input)).rejects.toThrow('tour khác')
  })

  it.each(['latest', 'live'])('detects Page path and Tour slug collisions in %s', async (state) => {
    const documents = state === 'latest' ? latest : live
    documents.pages.push({ ...page(), id: 99 })
    denied = [99]
    await expect(validateWingSideWrapper(req, input)).rejects.toThrow('chủ sở hữu khác')
    documents.pages.pop()
    documents['tour-products'].push({ ...tour(), id: 99, wrapperPage: 88 })
    await expect(validateWingSideWrapper(req, input)).rejects.toThrow('chủ sở hữu khác')
  })

  it('does not confuse same slugs in other sites', async () => {
    latest['tour-products'].push({ ...tour(), id: 99, site: 4, wrapperPage: 88 })
    latest.pages.push({ ...page(), id: 99, site: 4 })
    await expect(validateWingSideWrapper(req, input)).resolves.toMatchObject({ id: 20 })
  })

  it('uses requested locale without fallback', async () => {
    live.pages[0].title = { vi: 'Hạ Long' }
    await expect(validateWingSideWrapper(req, input)).rejects.toThrow('EN')
    await expect(validateWingSideWrapper(req, { ...input, locale: 'vi' })).resolves.toMatchObject({ title: 'Hạ Long' })
    await expect(tourGuard({ title: '', _status: 'published' })).rejects.toThrow('EN')
    req.locale = 'all'
    await expect(tourGuard({ _status: 'published' })).rejects.toThrow('ngôn ngữ')
  })

  it('requires access to the Page and the hub', async () => {
    denied = [20]
    await expect(validateWingSideWrapper(req, input)).rejects.toThrow('not accessible')
    denied = [30]
    await expect(validateWingSideWrapper(req, input)).rejects.toThrow('not accessible')
  })

  it('does not turn seed context into a publication bypass', async () => {
    req.user = null
    req.context = { seed: true }
    live.pages[0]._status = 'draft'
    await expect(tourGuard({ _status: 'published' })).rejects.toThrow('Hãy xuất bản')
    live.pages[0]._status = 'published'
    await expect(tourGuard({ _status: 'published' })).resolves.toMatchObject({ _status: 'published' })
  })

  it('preserves the old live route when saving a Tour draft', async () => {
    await expect(tourGuard({ _status: 'draft', slug: 'new-slug' })).resolves.toMatchObject({ slug: 'new-slug' })
    expect(live.pages[0].pathname).toBe('/tour/ha-long')
    await expect(tourGuard({ _status: 'published', slug: 'new-slug' })).rejects.toThrow('Xuất bản tour và trang')
  })

  it('requires the exact internal symbol pair for renaming a live Tour', async () => {
    live.pages[0].pathname = '/tour/new-slug'
    req.context = { wingSidePairContext: { tourID: 10, pageID: 20 } }
    await expect(tourGuard({ _status: 'published', slug: 'new-slug' })).rejects.toThrow('Xuất bản tour và trang')
    req.context = { [wingSidePairContext]: { tourID: 99, pageID: 20 } }
    await expect(tourGuard({ _status: 'published', slug: 'new-slug' })).rejects.toThrow('Xuất bản tour và trang')
    req.context = { [wingSidePairContext]: { tourID: 10, pageID: 20 } }
    await expect(tourGuard({ _status: 'published', slug: 'new-slug' })).resolves.toMatchObject({ slug: 'new-slug' })
  })

  it('requires a transaction for the trusted symbol', async () => {
    req.context = { [wingSidePairContext]: { tourID: 10, pageID: 20 } }
    req.transactionID = undefined
    await expect(tourGuard({ _status: 'published' })).rejects.toThrow('transaction')
  })

  it('cannot move a live WingSide tour to WingsGo to evade validation', async () => {
    await expect(tourGuard({ _status: 'published', site: 4 })).rejects.toThrow('chuyển site')
  })

  it('preserves regular Page and WingsGo writes', async () => {
    latest['tour-products'] = []
    live['tour-products'] = []
    await expect(pageGuard({ title: 'Ordinary page' })).resolves.toMatchObject({ title: 'Ordinary page' })
    await expect(tourGuard({ site: 4, _status: 'published' }, {})).resolves.toMatchObject({ site: 4 })
  })

  it('blocks standalone Page publication when the owner has no public version', async () => {
    live['tour-products'] = []
    await expect(pageGuard({ _status: 'published' })).rejects.toThrow('cùng nhau')
    expect(req.payload.update).not.toHaveBeenCalled()
  })

  it('allows only the exact trusted pair to publish a Page before its Tour', async () => {
    live['tour-products'] = []
    req.context = { [wingSidePairContext]: { tourID: 10, pageID: 20 } }
    await expect(pageGuard({ _status: 'published' })).resolves.toMatchObject({ _status: 'published' })
    req.context = { [wingSidePairContext]: { tourID: 99, pageID: 20 } }
    await expect(pageGuard({ _status: 'published' })).rejects.toThrow('cùng nhau')
  })

  it('keeps the live Page route while a new Tour and Page slug are drafts', async () => {
    tour().slug = 'new-slug'
    await expect(pageGuard({ _status: 'draft', pathname: '/tour/new-slug' })).resolves.toMatchObject({ _status: 'draft' })
    await expect(pageGuard({ _status: 'published', pathname: '/tour/new-slug' })).rejects.toThrow('URL khớp')
    req.context = { [wingSidePairContext]: { tourID: 10, pageID: 20 } }
    await expect(pageGuard({ _status: 'published', pathname: '/tour/new-slug' })).resolves.toMatchObject({ _status: 'published' })
    expect(live.pages[0].pathname).toBe('/tour/ha-long')
  })

  it('protects live Page ownership even when the latest Tour draft unlinks it', async () => {
    tour().wrapperPage = null
    await expect(pageGuard({ _status: 'published', pathname: '/tour/stolen' })).rejects.toThrow('URL khớp')
    await expect(pageGuard({ _status: 'draft', site: 4 })).rejects.toThrow('chủ sở hữu')
  })

  it('allows content-only edits to an already valid live pair', async () => {
    await expect(pageGuard({ title: 'Updated page' })).resolves.toMatchObject({ title: 'Updated page' })
    await expect(tourGuard({ title: 'Updated tour' })).resolves.toMatchObject({ title: 'Updated tour' })
  })

  it('retains existing CMS locales without borrowing another locale content', async () => {
    req.locale = 'it'
    tour().title.it = 'Tour italiano'
    live['tour-products'][0].title.it = 'Tour italiano'
    page().title.it = 'Pagina italiana'
    live.pages[0].title.it = 'Pagina italiana'
    await expect(tourGuard({ _status: 'published' })).resolves.toMatchObject({ _status: 'published' })
    await expect(pageGuard({ _status: 'published' })).resolves.toMatchObject({ _status: 'published' })
    delete live.pages[0].title.it
    await expect(tourGuard({ _status: 'published' })).rejects.toThrow('IT')
  })

  it('cannot publish an unowned Page over an existing live route', async () => {
    await expect(pageGuard({ ...localized(page(), 'en'), id: undefined }, {})).rejects.toThrow('chủ sở hữu khác')
  })

  it('permits first publication in Page then Tour order without a bypass', async () => {
    const product = localized(tour(), 'en')
    latest['tour-products'] = []
    live['tour-products'] = []
    const wrapper = localized(page(), 'en')
    latest.pages = latest.pages.filter((entry) => entry.id !== 20)
    live.pages = live.pages.filter((entry) => entry.id !== 20)
    await expect(pageGuard(wrapper, {})).resolves.toMatchObject({ pathname: '/tour/ha-long' })
    latest.pages.unshift(wrapper)
    live.pages.unshift(wrapper)
    await expect(tourGuard(product, {})).resolves.toMatchObject({ wrapperPage: 20 })
  })
})
