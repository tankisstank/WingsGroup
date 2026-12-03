import { webcrypto } from 'node:crypto'
import type { Payload } from 'payload'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resolvePublicTourRoute } from '@/tours/publicTourRoute'
import { mintPreviewHandoff, PREVIEW_HANDOFF_COOKIE } from '@/utilities/previewHandoff'

type RecordValue = Record<string, unknown>
const matches = (document: RecordValue, where: RecordValue): boolean =>
  Object.entries(where).every(([key, predicate]) => {
    if (key === 'and') return (predicate as RecordValue[]).every((item) => matches(document, item))
    return String(document[key]) === String((predicate as RecordValue).equals)
  })

const fixture = (sourcePath: string, status = 'published', siteID = 2) => {
  const page = { id: 324, site: siteID, pathname: sourcePath, _status: status, title: 'US096 source' }
  const payload = {
    collections: {},
    find: vi.fn(async (options: { collection: string; where: RecordValue }) => ({
      docs: options.collection === 'sites' ? [{
        id: 2, code: 'wings-go', primaryDomain: 'wingsgo.vn',
        supportedLocales: ['vi', 'en'], defaultLocale: 'vi',
      }] : options.collection === 'pages' && matches(page, options.where) ? [page] : [],
    })),
    db: {
      name: 'postgres', sessions: { snapshot: { db: {} } },
      execute: vi.fn(), beginTransaction: vi.fn(async () => 'snapshot'),
      commitTransaction: vi.fn(), rollbackTransaction: vi.fn(),
      findOne: vi.fn(async (options: { where: RecordValue }) => matches(page, options.where)
        ? { title: { vi: page.title }, layout: { vi: [] } } : null),
    },
  }
  const headers = (path: string) => new Headers({ 'x-site-host': 'wingsgo.vn', 'x-public-path': path })
  return { payload, page, headers, resolve: (path: string, renderable = false) =>
    resolvePublicTourRoute(payload as unknown as Payload, headers(path), Date.now() + 750, renderable) }
}

beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto)
  vi.stubEnv('PREVIEW_HANDOFF_SECRET', 'us096-projected-preview-only')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('US096 snapshot resolver uses the preserved CMS identity', () => {
  it.each([['/', '/tour'], ['/ve-wingsgo', '/']])(
    'checks public %s fallback against CMS %s', async (publicPath, sourcePath) => {
      const state = fixture(sourcePath)
      await expect(state.resolve(`/en${publicPath === '/' ? '' : publicPath}`)).resolves.toEqual({
        action: 'temporaryRedirect', target: publicPath, locale: 'vi',
      })
      state.page._status = 'draft'
      await expect(state.resolve(`/en${publicPath === '/' ? '' : publicPath}`)).resolves.toEqual({ action: 'notFound' })
    },
  )

  it.each([['/', '/tour'], ['/ve-wingsgo', '/']])(
    'validates localized renderability for %s using CMS %s', async (publicPath, sourcePath) => {
      const state = fixture(sourcePath)
      await expect(state.resolve(publicPath, true)).resolves.toEqual({ action: 'none' })
      expect(state.payload.db.findOne).toHaveBeenCalledWith(expect.objectContaining({
        where: { and: [{ id: { equals: 324 } }, { site: { equals: 2 } },
          { pathname: { equals: sourcePath } }, { _status: { equals: 'published' } }] },
      }))
    },
  )

  it('keeps EN preview bound to exact CMS ID, public role, locale and site', async () => {
    const state = fixture('/', 'draft')
    const headers = state.headers('/en/ve-wingsgo')
    const token = await mintPreviewHandoff({ collection: 'pages', documentID: '324',
      locale: 'en', defaultLocale: 'vi', path: '/ve-wingsgo', siteCode: 'wings-go', mode: 'draft' })
    headers.set('cookie', `${PREVIEW_HANDOFF_COOKIE}=${token}`)
    await expect(resolvePublicTourRoute(state.payload as unknown as Payload, headers)).resolves.toEqual({ action: 'none' })
    state.page.site = 3
    await expect(resolvePublicTourRoute(state.payload as unknown as Payload, headers)).resolves.toEqual({ action: 'notFound' })
  })

  it('does not use another site source for fallback', async () => {
    const state = fixture('/', 'published', 3)
    await expect(state.resolve('/en/ve-wingsgo')).resolves.toEqual({ action: 'notFound' })
  })

  it('does not advertise a draft-only page as published even with a valid preview cookie', async () => {
    const state = fixture('/', 'draft')
    const headers = state.headers('/ve-wingsgo')
    const token = await mintPreviewHandoff({ collection: 'pages', documentID: '324',
      locale: 'vi', defaultLocale: 'vi', path: '/ve-wingsgo', siteCode: 'wings-go', mode: 'draft' })
    headers.set('cookie', `${PREVIEW_HANDOFF_COOKIE}=${token}`)
    await expect(resolvePublicTourRoute(state.payload as unknown as Payload, headers))
      .resolves.toEqual({ action: 'none' })
    await expect(resolvePublicTourRoute(state.payload as unknown as Payload, headers, Date.now() + 750, true))
      .resolves.toEqual({ action: 'notFound' })
    expect(state.payload.db.findOne).not.toHaveBeenCalled()
  })
})
