import { APIError, type CollectionBeforeChangeHook, type PayloadRequest, type Where } from 'payload'

import { normalizeRelationID } from '@/access/roles'
import type { Page, TourProduct } from '@/payload-types'
import { normalizeTourSlug } from '@/utilities/normalizeTourSlug'
import { isSupportedLocale, type SupportedLocaleCode } from '@/utilities/locales'

// Next can bundle the route handler and the registered Payload hook separately.
export const wingSidePairContext: unique symbol = Symbol.for('wingstravel.wingSidePairPublication')

type Locale = SupportedLocaleCode
type Pair = { tourID: number; pageID: number }

export const wingSideRelationID = (value: Parameters<typeof normalizeRelationID>[0]) => {
  const id = Number(normalizeRelationID(value))
  return Number.isSafeInteger(id) && id > 0 ? id : undefined
}

export const wingSideLocale = (req: PayloadRequest): Locale => {
  if (!isSupportedLocale(req.locale)) {
    throw new APIError('Chọn một ngôn ngữ nội dung hợp lệ để lưu tour.', 422)
  }
  return req.locale
}

export const wingSideReadOptions = (req: PayloadRequest, locale: Locale) => ({
  req,
  locale,
  fallbackLocale: false as const,
  depth: 0,
  // Local system writes still run all invariants; authenticated reads retain access checks.
  overrideAccess: !req.user,
})

export const wingSidePair = async (req: PayloadRequest): Promise<Pair | undefined> => {
  const pair = (req.context as { [wingSidePairContext]?: Pair })?.[wingSidePairContext]
  if (!pair) return undefined
  if (!await req.transactionID || !Number.isSafeInteger(pair.tourID) ||
      !Number.isSafeInteger(pair.pageID) || pair.tourID <= 0 || pair.pageID <= 0) {
    throw new APIError('Xuất bản cặp cần transaction hợp lệ.', 409)
  }
  return pair
}

export const wingSideOwners = async (req: PayloadRequest, pageID: number, locale: Locale) => {
  const owners: TourProduct[] = []
  for (const draft of [true, false]) {
    const result = await req.payload.find({
      ...wingSideReadOptions(req, locale),
      collection: 'tour-products',
      draft,
      overrideAccess: true,
      pagination: false,
      limit: 0,
      where: {
        and: [
          { wrapperPage: { equals: pageID } },
          ...(draft ? [] : [{ _status: { equals: 'published' } }]),
        ],
      },
    })
    owners.push(...result.docs)
  }
  return owners
}

export const validateWingSideParent = async (
  req: PayloadRequest,
  page: Partial<Pick<Page, 'site' | 'parentPage'>>,
  siteID: number,
  locale: Locale,
) => {
  const parentID = wingSideRelationID(page.parentPage)
  if (wingSideRelationID(page.site) !== siteID || !parentID) {
    throw new APIError('Trang tour phải cùng site và có trang cha /tour.', 422)
  }
  const parent = await req.payload.findByID({
    ...wingSideReadOptions(req, locale),
    collection: 'pages',
    id: parentID,
    draft: true,
  })
  if (wingSideRelationID(parent.site) !== siteID || parent.pathname !== '/tour') {
    throw new APIError('Trang cha phải là /tour của cùng site.', 422)
  }
}

export const validateWingSideCollisions = async (
  req: PayloadRequest,
  { tourID, siteID, pageID, slug, locale }: {
    tourID: number | undefined
    siteID: number
    pageID: number
    slug: string
    locale: Locale
  },
) => {
  for (const draft of [true, false]) {
    const published: Where[] = draft ? [] : [{ _status: { equals: 'published' } }]
    const options = {
      ...wingSideReadOptions(req, locale),
      draft,
      overrideAccess: true,
      limit: 1,
    }
    const pages = await req.payload.find({
      ...options,
      collection: 'pages',
      where: { and: [
        { site: { equals: siteID } },
        { pathname: { equals: `/tour/${slug}` } },
        { id: { not_equals: pageID } },
        ...published,
      ] },
    })
    const tours = await req.payload.find({
      ...options,
      collection: 'tour-products',
      where: { and: [
        { site: { equals: siteID } },
        { slug: { equals: slug } },
        ...(tourID === undefined ? [] : [{ id: { not_equals: tourID } }]),
        ...published,
      ] },
    })
    if (pages.docs.length || tours.docs.length) {
      const collection = pages.docs.length ? 'pages' : 'tour-products'
      const conflict = pages.docs[0] ?? tours.docs[0]
      const visible = req.user && await req.payload.find({
        ...options, collection, overrideAccess: false, select: {}, where: { id: { equals: conflict.id } },
      })
      throw new APIError('Đường dẫn tour đã có chủ sở hữu khác.', 409, {
        field: 'slug',
        ...(visible?.docs.length ? { conflictLink: `/admin/collections/${collection}/${conflict.id}?locale=${locale}` } : {}),
      })
    }
  }
}

export async function validateWingSideWrapper(req: PayloadRequest, input: {
  tourID: number | undefined
  siteID: number
  pageID: number
  slug: string
  locale: Locale
  publishing: boolean
  allowPathChange: boolean
}): Promise<Page> {
  const { tourID, siteID, pageID, slug, locale, publishing, allowPathChange } = input
  if (!isSupportedLocale(locale) || !slug || slug !== normalizeTourSlug(slug)) {
    throw new APIError('Ngôn ngữ hoặc đường dẫn tour không hợp lệ.', 422)
  }
  const options = wingSideReadOptions(req, locale)
  const latest = await req.payload.findByID({
    ...options, collection: 'pages', id: pageID, draft: true,
  })
  await validateWingSideParent(req, latest, siteID, locale)
  const owners = await wingSideOwners(req, pageID, locale)
  if (owners.some((owner) => owner.id !== tourID)) {
    throw new APIError('Trang đã được liên kết với tour khác.', 409)
  }
  await validateWingSideCollisions(req, input)

  let page = latest
  if (publishing) {
    const published = await req.payload.find({
      ...options,
      collection: 'pages',
      draft: false,
      limit: 1,
      where: { and: [{ id: { equals: pageID } }, { _status: { equals: 'published' } }] },
    })
    if (!published.docs[0]) {
      throw new APIError('Hãy xuất bản Trang tour trước hoặc dùng Xuất bản tour và trang.', 422)
    }
    page = published.docs[0]
    await validateWingSideParent(req, page, siteID, locale)
    if (wingSideRelationID(page.parentPage) !== wingSideRelationID(latest.parentPage)) {
      throw new APIError('Trang nháp và công khai phải có cùng trang cha.', 422)
    }
  }
  if (publishing && (typeof page.title !== 'string' || !page.title.trim())) {
    throw new APIError(`Trang tour chưa có tiêu đề ${locale.toUpperCase()}.`, 422)
  }
  if (!allowPathChange && page.pathname !== `/tour/${slug}`) {
    throw new APIError('Đường dẫn Trang phải khớp /tour/<slug> của tour.', 422)
  }
  return page
}

export const validateWingSideTourPublication: CollectionBeforeChangeHook<TourProduct> = async ({
  data,
  originalDoc,
  req,
}) => {
  const next = { ...originalDoc, ...data }
  const siteID = wingSideRelationID(next.site)
  if (!siteID) return data
  const site = await req.payload.findByID({
    collection: 'sites', id: siteID, depth: 0, overrideAccess: !req.user, req,
  })
  const tourID = wingSideRelationID(originalDoc?.id)
  const publishing = next._status === 'published'
  let live: TourProduct | undefined
  if (publishing && tourID) {
    const result = await req.payload.find({
      collection: 'tour-products', draft: false, depth: 0, overrideAccess: true, req,
      limit: 1,
      where: { and: [{ id: { equals: tourID } }, { _status: { equals: 'published' } }] },
    })
    live = result.docs[0]
  }
  if (site.code !== 'wing-side') {
    if (live && wingSideRelationID(live.site) !== siteID) {
      const previousSite = await req.payload.findByID({
        collection: 'sites', id: wingSideRelationID(live.site)!, depth: 0, overrideAccess: true, req,
      })
      if (previousSite.code === 'wing-side') {
        throw new APIError('Không thể chuyển site của tour WingSide đang công khai.', 409)
      }
    }
    return data
  }
  const locale = wingSideLocale(req)
  const pageID = wingSideRelationID(next.wrapperPage)
  if (!pageID) {
    if (next.wrapperPage != null || publishing) {
      throw new APIError('Chọn Trang tour trên website trước khi xuất bản.', 422)
    }
    return data
  }
  if (publishing && (typeof next.title !== 'string' || !next.title.trim())) {
    throw new APIError(`Tour chưa có tiêu đề ${locale.toUpperCase()}.`, 422)
  }
  const pair = await wingSidePair(req)
  if (publishing && live && (
    live.slug !== next.slug || wingSideRelationID(live.site) !== siteID ||
    wingSideRelationID(live.wrapperPage) !== pageID
  ) && (pair?.tourID !== tourID || pair?.pageID !== pageID ||
    wingSideRelationID(live.site) !== siteID || wingSideRelationID(live.wrapperPage) !== pageID)) {
    throw new APIError('Dùng Xuất bản tour và trang để thay đổi URL đang công khai.', 409)
  }
  await validateWingSideWrapper(req, {
    tourID, siteID, pageID, slug: next.slug || '', locale, publishing, allowPathChange: !publishing,
  })
  return data
}
