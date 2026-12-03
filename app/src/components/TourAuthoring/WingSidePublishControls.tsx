'use client'

import { useDocumentInfo, useForm, useFormBackgroundProcessing, useFormModified, useFormProcessing, useLocale } from '@payloadcms/ui'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

type Props = {
  pageID: number
  pageUpdatedAt: string
  pathname: string
  pageStatus: string
  siteID: number
  domain: string
  tourSlug: string
}
type PublicState = {
  tourStatus?: string
  publicURL?: string
  livePageID?: number
  livePathname?: string
  liveTourSlug?: string
}

export default function WingSidePublishControls({ pageID, pageUpdatedAt, pageStatus, pathname, tourSlug }: Props) {
  const router = useRouter()
  const { id, data, hasPublishPermission, setData } = useDocumentInfo()
  const { code: locale } = useLocale()
  const { createFormData, dispatchFields, setModified, setSubmitted } = useForm()
  const modified = useFormModified()
  const formBusy = useFormProcessing()
  const autosaving = useFormBackgroundProcessing()
  const saving = useRef(false)
  const saved = useRef<{ id: number, updatedAt: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState<PublicState>({})
  const [syncPath, setSyncPath] = useState(false)
  const [error, setError] = useState('')
  const [conflictLink, setConflictLink] = useState('')
  const [uncertain, setUncertain] = useState(false)
  const [publishedURL, setPublishedURL] = useState('')
  const endpoint = (tourID: string | number) => `/api/wing-side-tour-publication/${tourID}?locale=${locale}`
  const target = `/tour/${tourSlug}`
  const editURL = (tourID: string | number) => `/admin/collections/tour-products/${tourID}?locale=${locale}`

  useEffect(() => {
    const controller = new AbortController()
    setSyncPath(false)
    setConflictLink('')
    setPublishedURL('')
    setError('')
    setLive({})
    if (id) {
      void fetch(`/api/wing-side-tour-publication/${id}?locale=${locale}`, { signal: controller.signal, cache: 'no-store' })
        .then(async response => {
          if (!response.ok) throw new Error('Không đọc được trạng thái công khai.')
          const state = await response.json()
          if (!controller.signal.aborted) setLive(state)
        })
        .catch(() => { if (!controller.signal.aborted) setError('Không đọc được trạng thái công khai.') })
    }
    return () => controller.abort()
  }, [id, locale, pageID, pageUpdatedAt, tourSlug])

  async function publish() {
    if (saving.current) return
    saving.current = true
    setBusy(true)
    setConflictLink('')
    setError('')
    let tourID = saved.current?.id ?? id
    let revision = saved.current?.updatedAt ?? data?.updatedAt
    try {
      if (modified || !tourID) {
        const query = `?locale=${locale}&depth=0&fallback-locale=null&draft=true`
        const response = await fetch('/api/tour-products' + (tourID ? '/' + tourID : '') + query, {
          method: tourID ? 'PATCH' : 'POST',
          headers: tourID && revision ? { 'x-tour-draft-revision': revision } : {},
          body: await createFormData({ _status: 'draft' }, { mergeOverrideData: true }),
        })
        const result = await response.json()
        if (!response.ok) {
          setSubmitted(true)
          const errors = result.errors?.flatMap((entry: { data?: { errors?: unknown[] } }) => entry.data?.errors ?? [])
          if (errors?.length) dispatchFields({ type: 'ADD_SERVER_ERRORS', errors })
          setConflictLink(result.errors?.[0]?.data?.conflictLink || '')
          setError(result.errors?.[0]?.message || 'Không lưu được bản nháp Tour.')
          return
        }
        tourID = result.doc.id
        revision = result.doc.updatedAt
        saved.current = { id: Number(tourID), updatedAt: revision }
        setData(result.doc)
        setModified(false)
      }
      if (!tourID || !revision) {
        setError('Cần lưu bản nháp Tour trước khi xuất bản.')
        return
      }
      const response = await fetch(endpoint(tourID), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageID, pageUpdatedAt, tourUpdatedAt: revision, syncPath }),
      })
      if (response.status >= 500) throw new Error('Không xác nhận được kết quả.')
      const result = await response.json()
      if (!response.ok) {
        setSubmitted(true)
        setError(result.message)
        setConflictLink(result.conflictLink || '')
        if (result.field === 'slug') dispatchFields({ type: 'ADD_SERVER_ERRORS', errors: [{ path: 'slug', message: result.message }] })
        if (result.errors) dispatchFields({ type: 'ADD_SERVER_ERRORS', errors: result.errors })
        return
      }
      setPublishedURL(result.publicURL)
      setLive({ tourStatus: 'published', publicURL: result.publicURL, livePathname: result.pathname, livePageID: pageID })
      if (result.refreshFailed) setError('Đã xuất bản. Bộ nhớ đệm chưa được làm mới.')
      if (!id) router.replace(editURL(tourID))
      else router.refresh()
      saved.current = null
    } catch {
      setUncertain(true)
      if (tourID) {
        try {
          const response = await fetch(endpoint(tourID), { cache: 'no-store' })
          if (response.ok) setLive(await response.json())
        } catch { /* Keep the reload action available after a network failure. */ }
      }
      setError('Mất phản hồi. Kiểm tra lại bản đã lưu trước khi thử lại.')
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  const needsSync = pathname !== target && (!live.liveTourSlug || live.liveTourSlug === tourSlug)
  const publicURL = publishedURL || (live.livePageID === pageID ? live.publicURL : undefined)
  return (
    <div>
      <p>Tour: {live.tourStatus === 'published' ? 'Đã xuất bản' : 'Bản nháp'} · Trang #{pageID}: {publishedURL || pageStatus === 'published' ? 'Đã xuất bản' : 'Có thay đổi nháp'}</p>
      {live.publicURL && <p>URL đang công khai: {live.publicURL}</p>}
      {needsSync && <label><input type="checkbox" checked={syncPath} onChange={event => setSyncPath(event.target.checked)} /> Đồng bộ đường dẫn khi xuất bản</label>}
      <button type="button" className="btn btn--style-primary" disabled={busy || formBusy || autosaving || uncertain || hasPublishPermission === false || (needsSync && !syncPath)} onClick={publish}>
        Xuất bản tour và trang
      </button>
      {error && <p role="alert">{error}</p>}
      {conflictLink && <a href={conflictLink} target="_blank" rel="noreferrer">Mở bản ghi trùng đường dẫn</a>}
      {error && (saved.current?.id || id) && <a href={editURL(saved.current?.id ?? id!)}>Tải lại bản nháp Tour</a>}
      {publicURL && <a href={publicURL} target="_blank" rel="noreferrer">Mở trang công khai</a>}
    </div>
  )
}
