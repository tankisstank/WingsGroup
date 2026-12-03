'use client'

import { PublishButton, useField } from '@payloadcms/ui'
import { useEffect, useState } from 'react'
import { tourAuthoringRelationID, type TourAuthoringRelation } from '@/utilities/tourAuthoring'

export default function TourPublishButton() {
  const { value } = useField<TourAuthoringRelation>({ path: 'site' })
  const siteID = tourAuthoringRelationID(value)
  const [site, setSite] = useState<{ id: number; code: string }>()
  useEffect(() => {
    const controller = new AbortController()
    if (siteID != null) {
      void fetch('/api/sites/' + encodeURIComponent(siteID) + '?depth=0&select[code]=true', { signal: controller.signal })
        .then(async response => {
          if (response.ok) {
            const result = await response.json()
            if (!controller.signal.aborted) setSite(result)
          }
        })
        .catch(() => {})
    }
    return () => controller.abort()
  }, [siteID])
  if (!site || String(site.id) !== String(siteID) || site.code === 'wing-side') return null
  return <PublishButton />
}
