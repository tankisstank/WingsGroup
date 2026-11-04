'use client'

import { FieldError, FieldLabel, useAuth, useDocumentInfo, useField } from '@payloadcms/ui'
import { useEffect, useMemo, useState } from 'react'

import {
  getTourAuthoringSiteState,
  tourAuthoringRelationID,
  type TourAuthoringSite,
} from '@/utilities/tourAuthoring'

type UserSite = number | string | { id?: number | string | null }
type SiteUser = { role?: string; sites?: UserSite[] }
type Props = {
  field?: { label?: string; required?: boolean }
  path: string
  readOnly?: boolean
}

export default function TourProductSiteField({ field, path, readOnly }: Props) {
  const { user } = useAuth<SiteUser>()
  const { data, isEditing } = useDocumentInfo()
  const { errorMessage, setValue, showError, value } = useField<number | string | null>({ path })
  const [sites, setSites] = useState<TourAuthoringSite[]>([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(false)

  const currentSite = data?.site as TourAuthoringSite | number | string | undefined
  const userSiteIDs = useMemo(
    () => (user?.sites || []).map((site) => tourAuthoringRelationID(site)).filter((site): site is number | string => site !== undefined),
    [user?.sites],
  )
  const isSuperAdmin = user?.role === 'super-admin'

  const effectiveSiteIDs = useMemo(() => {
    if (loading) return []
    if (isSuperAdmin) {
      return sites
        .map((site) => tourAuthoringRelationID(site))
        .filter((site): site is number | string => site !== undefined)
    }
    return sites
      .filter((site) => userSiteIDs.some((id) => String(id) === String(site.id)))
      .map((site) => tourAuthoringRelationID(site))
      .filter((site): site is number | string => site !== undefined)
  }, [isSuperAdmin, loading, sites, userSiteIDs])

  const state = getTourAuthoringSiteState({
    currentSite: value ?? currentSite,
    isNew: !isEditing,
    userSiteIDs: loading ? [] : effectiveSiteIDs,
  })
  const currentSiteID = tourAuthoringRelationID(value ?? currentSite)

  useEffect(() => {
    if (!loading && !isEditing && !readOnly && currentSiteID === undefined && effectiveSiteIDs.length === 1) {
      setValue(effectiveSiteIDs[0])
    }
  }, [currentSiteID, effectiveSiteIDs, isEditing, loading, readOnly, setValue])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setFetchError(false)
    void fetch('/api/sites?depth=0&limit=100&sort=name', { credentials: 'include' })
      .then((response) => {
        if (!response.ok) throw new Error('Failed to fetch sites')
        return response.json()
      })
      .then((result: { docs?: TourAuthoringSite[] }) => {
        if (!cancelled) {
          setSites(result.docs || [])
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSites([])
          setFetchError(true)
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const visibleSites = useMemo(() => {
    if (isSuperAdmin) return sites
    return sites.filter((site) => userSiteIDs.some((id) => String(id) === String(site.id)))
  }, [isSuperAdmin, sites, userSiteIDs])

  const selected = sites.find((site) => String(site.id) === String(currentSiteID)) ||
    (typeof currentSite === 'object' ? currentSite : undefined)
  const label = field?.label || 'Site'

  const outputText = selected?.name || selected?.code || (
    currentSiteID != null
      ? `Site #${currentSiteID}`
      : loading
        ? 'Đang tải danh sách site…'
        : fetchError
          ? 'Không thể tải danh sách site.'
          : state.kind === 'none'
            ? (userSiteIDs.length === 0 ? state.message : 'Không có site khả dụng.')
            : 'Đang chọn site…'
  )

  return (
    <div id={`field-${path}`}>
      <FieldLabel label={label} path={path} required={field?.required} />
      {!isEditing && state.kind === 'choose' && !readOnly ? (
        <select
          aria-label={label}
          onChange={(event) => {
            const raw = event.target.value
            if (!raw) {
              setValue(null)
              return
            }
            const matched = visibleSites.find((site) => String(site.id) === raw)
            setValue(matched ? matched.id : null)
          }}
          value={currentSiteID == null ? '' : String(currentSiteID)}
        >
          <option value="">Chọn site cho tour mới</option>
          {visibleSites.map((site) => <option key={site.id} value={site.id}>{site.name || site.code || `Site ${site.id}`}</option>)}
        </select>
      ) : (
        <output aria-label={`${label} đã cố định`} style={{ display: 'block', padding: '0.65rem 0.75rem', border: '1px solid var(--theme-elevation-150)', borderRadius: 4 }}>
          {outputText}
        </output>
      )}
      <p style={{ margin: '0.35rem 0 0', color: 'var(--theme-elevation-600)', fontSize: '0.8rem' }}>
        {isEditing ? 'Site của tour hiện hữu không thể đổi trong màn hình này.' : state.kind === 'fixed' ? 'Site được cố định theo quyền tài khoản.' : 'Chọn rõ site trước khi nhập nội dung tour.'}
      </p>
      <FieldError message={errorMessage} path={path} showError={showError} />
    </div>
  )
}
