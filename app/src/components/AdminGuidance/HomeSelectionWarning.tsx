'use client'

import React from 'react'
import { useFormFields } from '@payloadcms/ui'

type Props = {
  path: string
  destinations: readonly string[]
  styles: readonly string[]
}

export default function HomeSelectionWarning({ path, destinations, styles }: Props) {
  const homePath = path.slice(0, path.lastIndexOf('.'))
  const warning = useFormFields(([fields]) => {
    const missing: string[] = []
    for (const [name, keys, label] of [
      ['destinationTourSelections', destinations, 'Điểm đến'],
      ['styleTourSelections', styles, 'Phong cách'],
    ] as const) {
      const prefix = `${homePath}.${name}`
      const rows = fields[prefix]?.rows || []
      const selected = new Set(rows.flatMap((_, index) => {
        const row = `${prefix}.${index}`
        return fields[`${row}.tour`]?.value ? [fields[`${row}.key`]?.value] : []
      }))
      const absent = keys.filter((key) => !selected.has(key))
      if (absent.length) missing.push(`${label}: ${absent.join(', ')}`)
    }
    const featured = `${homePath}.featuredJourneySelections`
    const empty = [0, 1, 2].filter((index) => !fields[`${featured}.${index}.tour`]?.value)
    if (empty.length) missing.push(`Hành trình nổi bật: vị trí ${empty.map((index) => index + 1).join(', ')}`)
    return missing.join(' · ')
  })
  return warning ? <p role="status">Ô chưa chọn tour — {warning}. Bạn có thể lưu và bổ sung sau.</p> : null
}
