import { docAccessOperation, type PayloadRequest } from 'payload'

import { normalizeRelationID } from '@/access/roles'
import { validateWingSideWrapper, wingSidePairContext } from '@/collections/Tours/hooks/validateWingSideTourPublication'
import { normalizeTourSlug } from '@/utilities/normalizeTourSlug'
import { getCanonicalSiteOrigin, getSiteSitemapURL } from '@/utilities/siteSEO'
import { isPublicLocale, type SupportedLocaleCode } from '@/utilities/locales'
import { AuthoringError, canPublishForUser, finishTransaction, startPostgresTransaction } from './authoring'
import { authoringLockKey } from './authoringLock'
import { prepareWingSideTourRedirect } from './wingSideTourRedirect'

export type WingSidePublication = {
  tourID: number
  pageID: number
  tourUpdatedAt: string
  pageUpdatedAt: string
  locale: SupportedLocaleCode
  syncPath: boolean
}

const scoped = (req: PayloadRequest, locale: SupportedLocaleCode) =>
  ({ req, locale, depth: 0, fallbackLocale: false, overrideAccess: false }) as const

async function assertPublishAccess(req: PayloadRequest, collection: 'pages' | 'tour-products', id: number) {
  const permissions = await docAccessOperation({ collection: req.payload.collections[collection], id, req })
  const status = permissions.fields === true ? true : permissions.fields._status
  if (!permissions.update || !(status === true || status?.update)) {
    throw new AuthoringError('Bạn cần quyền xuất bản cả Tour và Trang.', 403, 'forbidden')
  }
}

export async function readWingSidePublication(req: PayloadRequest, tourID: number, locale: SupportedLocaleCode) {
  const options = scoped(req, locale)
  const tour = await req.payload.findByID({ ...options, collection: 'tour-products', id: tourID, draft: true })
  const siteID = Number(normalizeRelationID(tour.site))
  const site = await req.payload.findByID({ ...options, collection: 'sites', id: siteID })
  if (site.code !== 'wing-side') throw new AuthoringError('Thao tác chỉ dành cho WingSide.', 422)
  if (!isPublicLocale(locale) || (locale !== site.defaultLocale && !site.supportedLocales?.includes(locale))) {
    throw new AuthoringError('Site chưa mở ngôn ngữ này cho khách.', 422, 'invalid_locale')
  }
  const publicTours = await req.payload.find({
    ...options, collection: 'tour-products', limit: 1, draft: false,
    where: { and: [{ id: { equals: tourID } }, { site: { equals: siteID } }, { _status: { equals: 'published' } }] },
  })
  const liveTour = publicTours.docs[0]
  const livePageID = normalizeRelationID(liveTour?.wrapperPage)
  const pages = livePageID ? await req.payload.find({
    ...options, collection: 'pages', limit: 1, draft: false,
    where: { and: [{ id: { equals: livePageID } }, { site: { equals: siteID } }, { _status: { equals: 'published' } }] },
  }) : null
  const livePage = pages?.docs[0]
  const livePath = liveTour && livePage?.pathname === `/tour/${liveTour.slug}` && liveTour.title && livePage.title
    ? livePage.pathname : null
  const publicURL = livePath ? getSiteSitemapURL({
    defaultLocale: site.defaultLocale, locale, path: livePath,
    origin: getCanonicalSiteOrigin({ site, requestOrigin: 'https://' + site.primaryDomain }),
  }) : null
  return { tour, site, liveTour, livePage, livePath, publicURL }
}

export async function publishWingSideTour(req: PayloadRequest, input: WingSidePublication) {
  const { tourID, pageID, locale } = input
  if (!req.user || !canPublishForUser(req)) throw new AuthoringError('Bạn cần quyền xuất bản.', 403)
  const options = scoped(req, locale)
  const initial = await req.payload.findByID({
    ...options, collection: 'tour-products', id: tourID, draft: true, select: { site: true },
  })
  const siteID = Number(normalizeRelationID(initial.site))
  await startPostgresTransaction(req.payload, req, authoringLockKey(String(siteID)))
  const previousContext = req.context
  try {
    const { tour, site, liveTour, livePage, livePath } = await readWingSidePublication(req, tourID, locale)
    if (site.id !== siteID || Number(normalizeRelationID(tour.wrapperPage)) !== pageID ||
        tour.updatedAt !== input.tourUpdatedAt) {
      throw new AuthoringError('Tour hoặc liên kết đã thay đổi. Hãy tải lại trước khi xuất bản.', 409, 'stale_revision')
    }
    await assertPublishAccess(req, 'tour-products', tourID)
    await assertPublishAccess(req, 'pages', pageID)
    const slug = normalizeTourSlug(tour.slug)
    if (!slug || tour.slug !== slug || !tour.title?.trim()) {
      throw new AuthoringError('Kiểm tra tên và đường dẫn tour trong ngôn ngữ đang sửa.', 422, 'invalid_tour')
    }
    const page = await validateWingSideWrapper(req, {
      tourID, siteID, pageID, slug, locale, publishing: false, allowPathChange: true,
    })
    if (page.updatedAt !== input.pageUpdatedAt) {
      throw new AuthoringError('Trang đã có phiên bản mới. Hãy tải lại trước khi xuất bản.', 409, 'stale_revision')
    }
    const pathname = `/tour/${slug}`
    const rename = Boolean(liveTour && liveTour.slug !== slug)
    if (rename && (!livePath || livePage?.id !== pageID)) {
      throw new AuthoringError('Không xác định được trang công khai sở hữu URL cũ.', 409, 'ambiguous_owner')
    }
    if (page.pathname !== pathname && !rename && !input.syncPath) {
      throw new AuthoringError('Chọn đồng bộ đường dẫn trước khi xuất bản.', 422, 'path_mismatch')
    }
    req.context = { ...previousContext, disableRevalidate: true, [wingSidePairContext]: { tourID, pageID } }
    await prepareWingSideTourRedirect(req, { siteID, tourID, pageID, from: rename ? livePath : null, to: pathname })
    if (page._status !== 'published' || page.pathname !== pathname) {
      const published = await req.payload.update({
        ...options, collection: 'pages', id: pageID, draft: true, overrideLock: false,
        data: { _status: 'published', ...(page.pathname === pathname ? {} : { pathname, slug }) },
      })
      if (published.pathname !== pathname || published._status !== 'published') {
        throw new AuthoringError('Trang chưa có đường dẫn công khai hợp lệ.', 422, 'path_mismatch')
      }
    }
    if (tour._status !== 'published') {
      await req.payload.update({
        ...options, collection: 'tour-products', id: tourID, draft: true, overrideLock: false, data: { _status: 'published' },
      })
    }
    const committed = await readWingSidePublication(req, tourID, locale)
    if (committed.livePath !== pathname || committed.livePage?.id !== pageID || !committed.publicURL) {
      throw new AuthoringError('Không xác nhận được cặp Tour và Trang đã chọn.', 409)
    }
    const result = { publicURL: committed.publicURL, pathname, previousPath: livePage?.pathname ?? null, renamed: rename }
    await finishTransaction(req, true)
    return result
  } catch (error) {
    await finishTransaction(req, false)
    throw error
  } finally {
    req.context = previousContext
  }
}
