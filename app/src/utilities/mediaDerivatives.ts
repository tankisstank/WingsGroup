const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

export interface DerivativeEntry {
  format: 'avif' | 'webp'
  url: string
  width: number
}

export const getGeneratedDerivativeEntries = (resource: unknown): DerivativeEntry[] => {
  const record = isRecord(resource) ? resource : {}

  return Object.entries(isRecord(record.sizes) ? record.sizes : {}).flatMap(([name, value]) => {
    const match = /^wingsgroup-v3-(640|960|1440)-(avif|webp)$/u.exec(name)
    if (!match || !isRecord(value)) return []

    const filename = typeof value.filename === 'string' && value.filename.trim() ? value.filename.trim() : ''
    const url =
      typeof value.url === 'string' && value.url.trim()
        ? value.url.trim()
        : filename
          ? `/api/media/file/${filename}`
          : ''
    if (!url) return []

    // AC6 WP1: Use verified metadata width; drop missing/invalid width, never advertise 1440w purely from size name
    const rawWidth = value.width
    const width =
      typeof rawWidth === 'number' && Number.isFinite(rawWidth) && rawWidth > 0
        ? Math.round(rawWidth)
        : null
    if (!width) return []

    return [{ format: match[2] as 'avif' | 'webp', url, width }]
  })
}

