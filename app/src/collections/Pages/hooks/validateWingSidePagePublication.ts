import { APIError, type CollectionBeforeChangeHook } from 'payload'
import type { Page } from '@/payload-types'
import { isSupportedLocale } from '@/utilities/locales'

import {
  validateWingSideCollisions,
  validateWingSideParent,
  wingSideLocale,
  wingSideOwners,
  wingSidePair,
  wingSideReadOptions,
  wingSideRelationID,
} from '@/collections/Tours/hooks/validateWingSideTourPublication'

export const validateWingSidePagePublication: CollectionBeforeChangeHook<Page> = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  const pageID = wingSideRelationID(originalDoc?.id)
  const next = { ...originalDoc, ...data }
  const nextSiteID = wingSideRelationID(next.site)
  if (operation === 'create' && req.user && nextSiteID && next.pathname?.startsWith('/tour/')) {
    const site = await req.payload.findByID({
      collection: 'sites', id: nextSiteID, depth: 0, overrideAccess: false, req,
    })
    if (site.code === 'wing-side') {
      // beforeOperation holds the site lock; a saved, unlinked Tour does not reserve a Page path.
      for (const draft of [true, false]) {
        const occupied = await req.payload.find({
          ...wingSideReadOptions(req, isSupportedLocale(req.locale) ? req.locale : 'vi'),
          collection: 'pages',
          draft,
          overrideAccess: true,
          select: {},
          limit: 1,
          where: { and: [
            { site: { equals: nextSiteID } },
            { pathname: { equals: next.pathname } },
            ...(draft ? [] : [{ _status: { equals: 'published' } }]),
          ] },
        })
        if (occupied.docs.length) {
          throw new APIError(
            'Đường dẫn này đã có Trang tour. Vui lòng dùng Trang hiện có hoặc chọn đường dẫn khác.',
            409,
            { code: 'wrapper_path_occupied', field: 'pathname' },
          )
        }
      }
    }
  }
  // Ownership includes the live version even if a newer draft has unlinked this Page.
  const owners = pageID
    ? await wingSideOwners(req, pageID, isSupportedLocale(req.locale) ? req.locale : 'vi')
    : []
  if (!owners.length) {
    const siteID = wingSideRelationID(next.site)
    if (!siteID || next._status !== 'published' || !next.pathname?.startsWith('/tour/')) return data
    const site = await req.payload.findByID({
      collection: 'sites', id: siteID, depth: 0, overrideAccess: !req.user, req,
    })
    if (site.code !== 'wing-side') return data
    const locale = wingSideLocale(req)
    await validateWingSideParent(req, next, siteID, locale)
    await validateWingSideCollisions(req, {
      tourID: undefined, siteID, pageID: pageID ?? 0,
      slug: next.pathname.slice('/tour/'.length), locale,
    })
    return data
  }
  const sites = new Set(owners.map((owner) => wingSideRelationID(owner.site)))
  let wingSide = false
  for (const siteID of sites) {
    if (!siteID) continue
    const site = await req.payload.findByID({
      collection: 'sites', id: siteID, depth: 0, overrideAccess: true, req,
    })
    if (site.code === 'wing-side') wingSide = true
  }
  if (!wingSide) return data
  const locale = wingSideLocale(req)
  const ownerIDs = new Set(owners.map((owner) => owner.id))
  const siteID = wingSideRelationID(next.site)
  if (!pageID || ownerIDs.size !== 1 || sites.size !== 1 || !siteID || !sites.has(siteID)) {
    throw new APIError('Trang tour có site hoặc chủ sở hữu không hợp lệ.', 409)
  }
  await validateWingSideParent(req, next, siteID, locale)
  if (next._status !== 'published') return data

  const options = wingSideReadOptions(req, locale)
  const tourID = owners[0].id
  const pair = await wingSidePair(req)
  const paired = pair?.tourID === tourID && pair.pageID === pageID
  const result = await req.payload.find({
    ...options,
    collection: 'tour-products',
    draft: paired,
    limit: 1,
    where: { and: [
      { id: { equals: tourID } },
      { site: { equals: siteID } },
      { wrapperPage: { equals: pageID } },
      ...(paired ? [] : [{ _status: { equals: 'published' } }]),
    ] },
  })
  const tour = result.docs[0]
  if (!tour || typeof tour.title !== 'string' || !tour.title.trim()) {
    throw new APIError('Xuất bản Tour và Trang cùng nhau trong ngôn ngữ đang sửa.', 422)
  }
  if (typeof next.title !== 'string' || !next.title.trim() ||
      next.pathname !== `/tour/${tour.slug}`) {
    throw new APIError('Trang phải có tiêu đề đúng ngôn ngữ và URL khớp tour công khai.', 422)
  }
  const publicPages = await req.payload.find({
    ...options,
    collection: 'pages',
    draft: false,
    limit: 1,
    where: { and: [{ id: { equals: pageID } }, { _status: { equals: 'published' } }] },
  })
  const live = publicPages.docs[0]
  if (!paired && live && (
    live.pathname !== next.pathname ||
    wingSideRelationID(live.parentPage) !== wingSideRelationID(next.parentPage)
  )) {
    throw new APIError('Dùng Xuất bản tour và trang để thay đổi URL đang công khai.', 409)
  }
  await validateWingSideCollisions(req, { tourID, siteID, pageID, slug: tour.slug!, locale })
  return data
}
