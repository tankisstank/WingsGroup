'use client'

import { Drawer, useLocale } from '@payloadcms/ui'
import { useEffect, useRef, useState } from 'react'
import type { Page } from '@/payload-types'

type Props = {
  drawerSlug: string
  initialData: Record<string, unknown>
  publicURL: string
  onCancel: () => void
  onPathConflict: () => void
  onSave: (result: { doc: Page }) => void
}

export default function WingSidePageDrawer({ drawerSlug, initialData, onCancel, onPathConflict, onSave, publicURL }: Props) {
  const { code: locale } = useLocale()
  const [title, setTitle] = useState(String(initialData.title))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  async function save() {
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/pages?depth=0&draft=true&fallback-locale=null&locale=' + encodeURIComponent(locale), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...initialData, title: title.trim(), _status: 'draft' }),
      })
      const result = await response.json()
      if (!mounted.current) return
      if (response.status === 409 && result.errors?.some((entry: { data?: { code?: string } }) => entry.data?.code === 'wrapper_path_occupied')) {
        onPathConflict()
        return
      }
      if (!response.ok || result.doc?._status !== 'draft') {
        setError(result.errors?.[0]?.message || 'Không lưu được trang nháp.')
        return
      }
      onSave(result)
    } catch {
      setError('Mất phản hồi. Kiểm tra danh sách Trang trước khi tạo lại.')
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }
  return (
    <Drawer slug={drawerSlug} title="Tạo trang cho tour này" gutter>
      <label>Tiêu đề trang<input id="wing-side-page-title" value={title} onChange={event => setTitle(event.target.value)} /></label>
      <label>Đường dẫn tour<input id="wing-side-page-slug" readOnly value={String(initialData.slug)} /></label>
      <label>URL đầy đủ<input readOnly value={publicURL} /></label>
      {error && <p role="alert">{error}</p>}
      <button type="button" disabled={busy || !title.trim()} onClick={save}>Lưu nháp trang</button>
      <button type="button" disabled={busy} onClick={onCancel}>Hủy</button>
    </Drawer>
  )
}
