'use client'

import { RelationshipField, useDocumentDrawer, useDocumentEvents, useDocumentInfo, useField, useLocale } from '@payloadcms/ui'
import type { RelationshipFieldClientProps } from 'payload'
import { useEffect, useRef, useState } from 'react'

import type { Page, Site } from '@/payload-types'
import { createLayoutPresetData } from '@/utilities/layoutPresets'
import { normalizeTourSlug } from '@/utilities/normalizeTourSlug'
import { buildLocaleSwitchHref, isSupportedLocale } from '@/utilities/sitePaths'
import { tourAuthoringRelationID, type TourAuthoringRelation } from '@/utilities/tourAuthoring'
import WingSidePublishControls from './WingSidePublishControls'
import WingSidePageDrawer from './WingSidePageDrawer'
import { findWingSideWrapper, type WrapperMatch } from './findWingSideWrapper'

type WrapperPage = Pick<Page, 'id' | 'title' | 'site' | 'parentPage' | 'pathname' | '_status' | 'updatedAt'>

function WingSideEditor({ site, path, readOnly }: { site: Site; path: string; readOnly?: boolean }) {
  const { code: locale } = useLocale()
  const { id: tourID } = useDocumentInfo()
  const { value, setValue } = useField<TourAuthoringRelation>({ path })
  const { value: title } = useField<string>({ path: 'title' })
  const { value: slug } = useField<string>({ path: 'slug' })
  const { value: summary } = useField<string>({ path: 'summary' })
  const { mostRecentUpdate } = useDocumentEvents()
  const pageID = tourAuthoringRelationID(value)
  const pageRevision = mostRecentUpdate?.entitySlug === 'pages' && String(mostRecentUpdate.id) === String(pageID)
    ? mostRecentUpdate.updatedAt
    : undefined
  const [page, setPage] = useState<WrapperPage | null>(null)
  const [pageError, setPageError] = useState('')
  const [createError, setCreateError] = useState('')
  const [match, setMatch] = useState<WrapperMatch | null>(null)
  const [busy, setBusy] = useState(false)
  const [revision, setRevision] = useState(0)
  const [initialData, setInitialData] = useState<Record<string, unknown>>()
  const createRequest = useRef<AbortController | null>(null)
  const [, , { drawerSlug, openDrawer, closeDrawer, isDrawerOpen }] = useDocumentDrawer({
    collectionSlug: 'pages',
  })

  const tourSlug = normalizeTourSlug(slug)
  useEffect(() => {
    setMatch(null)
    setCreateError('')
    setInitialData(undefined)
    setBusy(false)
    return () => {
      createRequest.current?.abort()
      closeDrawer()
    }
  }, [closeDrawer, tourID, tourSlug])

  useEffect(() => {
    const controller = new AbortController()
    setPage(null)
    if (pageID != null) {
      setPageError('')
      const query = new URLSearchParams({ depth: '0', draft: 'true', locale, 'fallback-locale': 'none' })
      void fetch(`/api/pages/${encodeURIComponent(pageID)}?${query}`, {
        credentials: 'include',
        cache: 'no-store',
        signal: controller.signal,
      }).then(async (response) => {
        if (!response.ok) throw new Error('Không thể tải trang đã chọn. Hãy thử lại hoặc chọn trang khác.')
        const loaded: WrapperPage = await response.json()
        if (controller.signal.aborted) return
        if (String(tourAuthoringRelationID(loaded.site)) !== String(site.id)) {
          setPageError('Trang đã chọn không thuộc Site hiện tại. Hãy chọn lại trang.')
          if (!readOnly) setValue(null)
          return
        }
        setPage(loaded)
      }).catch((error: Error) => {
        if (!controller.signal.aborted) setPageError(error.message)
      })
    }
    return () => controller.abort()
  }, [locale, pageID, pageRevision, readOnly, revision, setValue, site.id])

  const pathname = tourSlug ? `/tour/${tourSlug}` : ''
  const domain = site.primaryDomain.replace(/\/$/, '')
  const fullURL = (route: string) => {
    const localized = isSupportedLocale(locale)
      ? buildLocaleSwitchHref(route, locale, site.defaultLocale)
      : route
    return `${/^https?:\/\//.test(domain) ? domain : `https://${domain}`}${localized}`
  }

  async function createPage(afterConflict = false) {
    if (readOnly || busy) return
    const missing = [!title?.trim() && 'Tên tour', !tourSlug && 'Đường dẫn tour'].filter(Boolean)
    if (missing.length) {
      setCreateError(`Nhập ${missing.join(' và ')} trước khi tạo trang.`)
      return
    }
    const controller = new AbortController()
    createRequest.current?.abort()
    createRequest.current = controller
    setBusy(true)
    setCreateError('')
    setMatch(null)
    const query = new URLSearchParams({
      depth: '0',
      draft: 'true',
      locale,
      'fallback-locale': 'none',
      limit: '2',
      'where[site][equals]': String(site.id),
      'where[pathname][equals]': '/tour',
    })
    try {
      const response = await fetch(`/api/pages?${query}`, {
        credentials: 'include',
        cache: 'no-store',
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('Không thể tìm trang cha Tours. Hãy thử lại.')
      const result: { docs: WrapperPage[] } = await response.json()
      if (controller.signal.aborted) return
      const parent = result.docs[0]
      if (result.docs.length !== 1 || !parent || parent.pathname !== '/tour' ||
        String(tourAuthoringRelationID(parent.site)) !== String(site.id)) {
        throw new Error('Cần đúng một trang cha /tour thuộc Site hiện tại và có quyền đọc trước khi tạo trang.')
      }
      const existing = await findWingSideWrapper(site.id, parent.id, tourSlug, locale, tourID, controller.signal)
      if (controller.signal.aborted) return
      if (existing) {
        setMatch(existing)
        return
      }
      if (afterConflict) {
        setCreateError('URL vừa có trang khác sử dụng. Hãy kiểm tra lại URL hoặc liên hệ quản trị Site.')
        return
      }
      setInitialData({
        ...createLayoutPresetData('tour-conversion', { title: title.trim(), summary: summary || title }),
        _status: 'draft',
        generateSlug: false,
        layoutPresetKey: 'tour-conversion',
        title: title.trim(),
        site: site.id,
        parentPage: parent.id,
        slug: tourSlug,
        pathname,
        meta: { title: title.trim(), description: summary || title },
      })
      openDrawer()
    } catch (error) {
      if (!controller.signal.aborted) setCreateError((error as Error).message)
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  const selectedPage = page && String(page.id) === String(pageID) ? page : null
  const reusable = match?.reusable

  return (
    <div>
      {pathname && domain && (
        <label>
          {selectedPage ? 'URL sau khi xuất bản' : 'URL dự kiến'}
          <input aria-label={selectedPage ? 'URL sau khi xuất bản' : 'URL dự kiến'} readOnly value={fullURL(pathname)} />
        </label>
      )}
      {!readOnly && (
        <button disabled={busy} onClick={() => void createPage()} type="button">
          {busy ? 'Đang kiểm tra URL…' : match ? 'Kiểm tra lại URL' : 'Tạo trang cho tour này'}
        </button>
      )}
      {createError && <p role="alert">{createError}</p>}
      {match && (
        <div role="status">
          <p>{reusable && reusable.id === pageID ? 'Tour đã liên kết với trang này.' : match.message}</p>
          {match.pages.length > 0 && <ul>
            {match.pages.map(item => (
              <li key={item.id}>
                <a href={`/admin/collections/pages/${item.id}?locale=${encodeURIComponent(locale)}`} target="_blank" rel="noreferrer">
                  Trang #{item.id}{item.title ? ` · ${item.title}` : ''}
                </a> · {item._status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}
              </li>
            ))}
          </ul>}
          {!readOnly && reusable && reusable.id !== pageID && (
            <button type="button" onClick={() => {
              setValue(reusable.id)
              setMatch(null)
            }}>Dùng trang #{reusable.id}</button>
          )}
        </div>
      )}
      {pageError && (
        <div role="alert">
          <p>{pageError}</p>
          <button onClick={() => setRevision((current) => current + 1)} type="button">Tải lại trang</button>
        </div>
      )}
      {pageID != null && !selectedPage && !pageError && <p role="status">Đang tải trang đã chọn…</p>}
      {selectedPage && (
        <div>
          <p>Trang được liên kết: {selectedPage.title || 'Chưa có tiêu đề'} (#{selectedPage.id})</p>
          {selectedPage.pathname && domain && (
            <label>
              URL của bản trang đang sửa
              <input aria-label="URL của bản trang đang sửa" readOnly value={fullURL(selectedPage.pathname)} />
            </label>
          )}
          {!readOnly && (
            <WingSidePublishControls
              pageID={selectedPage.id}
              pageUpdatedAt={selectedPage.updatedAt}
              pathname={selectedPage.pathname || ''}
              pageStatus={selectedPage._status || 'draft'}
              siteID={site.id}
              domain={site.primaryDomain}
              tourSlug={tourSlug}
            />
          )}
        </div>
      )}
      {isDrawerOpen && initialData && (
        <WingSidePageDrawer
          drawerSlug={drawerSlug}
          onCancel={closeDrawer}
          publicURL={fullURL(String(initialData.pathname))}
          initialData={initialData}
          onPathConflict={() => {
            closeDrawer()
            void createPage(true)
          }}
          onSave={({ doc }) => {
            if (readOnly || createRequest.current?.signal.aborted) return
            const savedPage = doc as WrapperPage
            if (typeof savedPage.id !== 'number' || String(tourAuthoringRelationID(savedPage.site)) !== String(site.id)) {
              setCreateError('Trang đã lưu không thuộc Site hiện tại. Lựa chọn trang trước đó được giữ nguyên.')
              return
            }
            setValue(savedPage.id)
            setPage(savedPage)
            setRevision((current) => current + 1)
            closeDrawer()
          }}
        />
      )}
    </div>
  )
}

export default function WingSideWrapperField(props: RelationshipFieldClientProps) {
  const { value: siteValue } = useField<TourAuthoringRelation>({ path: 'site' })
  const { value, setValue } = useField<TourAuthoringRelation>({ path: props.path })
  const { code: locale } = useLocale()
  const siteID = tourAuthoringRelationID(siteValue)
  const previousSiteID = useRef(siteID)
  const [site, setSite] = useState<Site | null>(null)
  const [siteError, setSiteError] = useState('')
  const [notice, setNotice] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (String(previousSiteID.current) !== String(siteID)) {
      if (!props.readOnly && tourAuthoringRelationID(value) != null) {
        setValue(null)
        setNotice('Site đã thay đổi. Hãy chọn lại Trang tour trên website cho Site mới.')
      }
      previousSiteID.current = siteID
    }
  }, [props.readOnly, setValue, siteID, value])

  useEffect(() => {
    const controller = new AbortController()
    setSite(null)
    setSiteError('')
    if (siteID != null) {
      void fetch(`/api/sites/${encodeURIComponent(siteID)}?depth=0`, {
        credentials: 'include',
        signal: controller.signal,
      }).then(async (response) => {
        if (!response.ok) throw new Error('Không thể tải Site. Hãy thử lại.')
        const result: Site = await response.json()
        if (!controller.signal.aborted) setSite(result)
      }).catch((error: Error) => {
        if (!controller.signal.aborted) setSiteError(error.message)
      })
    }
    return () => controller.abort()
  }, [revision, siteID])

  const currentSite = site && String(site.id) === String(siteID) ? site : null
  const isWingSide = currentSite?.code === 'wing-side'

  return (
    <div id={`field-${props.path}`}>
      <RelationshipField
        {...props}
        field={{
          ...props.field,
          admin: {
            ...props.field.admin,
            ...(isWingSide ? { allowCreate: false } : {}),
          },
        }}
        readOnly={props.readOnly || !currentSite}
      />
      {siteID == null && <p role="status">Chọn Site trước khi tạo hoặc chọn trang cho tour.</p>}
      {notice && <p role="status">{notice}</p>}
      {siteError && (
        <div role="alert">
          <p>{siteError}</p>
          <button onClick={() => setRevision((current) => current + 1)} type="button">Tải lại Site</button>
        </div>
      )}
      {isWingSide && currentSite && (
        <WingSideEditor key={`${siteID}:${locale}`} path={props.path} readOnly={props.readOnly} site={currentSite} />
      )}
    </div>
  )
}
