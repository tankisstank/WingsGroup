'use client'

import React, { useEffect, useRef, useState } from 'react'
import { WingsGoHeroFeatureTile, WingsGoHeroSideTile } from '@/heros/WingsGoCommerceHero'
import { WingsGoTourCard } from '@/tours/WingsGoTourCard'
import { getSiteThemeTokens } from '@/utilities/siteTheme'
import type { CuratedTourCardData, SimulatorViewportMode } from './types'

interface Props {
  tours: CuratedTourCardData[]
  locale?: 'en' | 'vi'
  loading?: boolean
  error?: string | null
}

const viewportWidths = { desktop: 1440, tablet: 768, mobile: 390 }
const previewTheme = getSiteThemeTokens({ branding: { themeKey: 'wings-go' } }, { siteCode: 'wings-go' })

export const LiveSimulatorPreview: React.FC<Props> = ({
  tours,
  locale = 'vi',
  loading = false,
  error,
}) => {
  const [mode, setMode] = useState<SimulatorViewportMode>('desktop')
  const viewportContainer = useRef<HTMLDivElement>(null)
  const [availableWidth, setAvailableWidth] = useState<number | null>(null)
  useEffect(() => {
    if (!viewportContainer.current || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width > 0) setAvailableWidth(entry.contentRect.width)
    })
    observer.observe(viewportContainer.current)
    return () => observer.disconnect()
  }, [])
  const isEn = locale === 'en'
  const heroCount = Math.min(tours.length, 3)
  const renderSlot = (tour: CuratedTourCardData, index: number) => {
    const card = tour.previewCard
    const slot = index + 1
    return (
      <div
        className={`sim-public-slot ${index === 0 ? 'sim-public-slot--main' : ''} ${index === 0 && heroCount === 1 ? 'sim-public-slot--single' : ''} ${index === 1 && heroCount === 2 ? 'sim-public-slot--tall' : ''}`}
        data-slot={slot}
        data-testid={`sim-${index < 3 ? 'hero' : 'catalog'}-card-${tour.id}`}
        key={String(tour.id)}
      >
        <small className="sim-slot-label">#{slot}</small>
        {card ? (
          index === 0 ? (
            <WingsGoHeroFeatureTile card={card} locale={locale} className={heroCount === 1 ? 'wingsgo-hero-mosaic__tile--single' : undefined} />
          ) : index < 3 ? (
            <WingsGoHeroSideTile card={card} locale={locale} tall={heroCount === 2} />
          ) : (
            <WingsGoTourCard card={card} locale={locale} layout="wide" />
          )
        ) : (
          <div className="sim-invalid-slot">
            <strong>{tour.title}</strong>
            <p>{isEn ? 'Not shown in the public catalog' : 'Chưa hiển thị trong catalog công khai'}</p>
          </div>
        )}
        {tour.warnings?.length ? (
          <ul className="sim-slot-warnings">
            {tour.warnings.map((warning) => <li key={warning}>{warning}</li>)}
          </ul>
        ) : !card ? (
          <p className="sim-slot-warnings">{isEn ? 'Waiting for validated preview data' : 'Đang chờ dữ liệu mô phỏng đã kiểm tra'}</p>
        ) : null}
      </div>
    )
  }

  return (
    <div className="curation-simulator-panel" data-testid="live-simulator-panel" aria-busy={loading}>
      <div className="simulator-topbar">
        <div className="simulator-badge">
          <span className="live-dot" aria-hidden="true" />
          <span>{isEn ? 'WingsGo live preview' : 'Mô phỏng WingsGo Live'}</span>
        </div>
        <div className="device-switch-group" role="group" aria-label={isEn ? 'Preview viewport' : 'Khung nhìn mô phỏng'}>
          {(Object.keys(viewportWidths) as SimulatorViewportMode[]).map((device) => (
            <button
              type="button"
              className={mode === device ? 'active' : ''}
              aria-pressed={mode === device}
              key={device}
              onClick={() => setMode(device)}
            >
              {device} {viewportWidths[device]}px
            </button>
          ))}
        </div>
      </div>
      {error ? <p role="alert" className="sim-slot-warnings">{error}</p> : null}
      {loading ? <p role="status">{isEn ? 'Loading preview…' : 'Đang tải mô phỏng…'}</p> : null}
      <div className="simulator-viewport-container" ref={viewportContainer}>
        <div
          className={`simulator-device-frame mode-${mode} sim-public-viewport`}
          data-testid="simulator-viewport"
          data-viewport-width={viewportWidths[mode]}
          style={{
            ...previewTheme.style,
            width: viewportWidths[mode],
            zoom: availableWidth ? Math.min(1, availableWidth / viewportWidths[mode]) : 1,
          }}
          lang={locale}
        >
          <div className="sim-browser-bar">wingsgo.vn/{isEn ? 'en/' : ''}tour · {viewportWidths[mode]}px</div>
          <div
            className="sim-public-content"
            onClickCapture={(event) => {
              if ((event.target as HTMLElement).closest('a')) event.preventDefault()
            }}
          >
            {!loading && !error ? tours.length === 0 ? (
              <p>{isEn ? 'Select tours to preview.' : 'Chọn tour để xem mô phỏng.'}</p>
            ) : (
              <>
                <h3>{isEn ? 'Hero: main #1 · side #2–#3' : 'Hero: chính #1 · ô phụ #2–#3'}</h3>
                <div className="sim-public-hero" data-hero-count={heroCount}>
                  {tours.slice(0, 3).map(renderSlot)}
                </div>
                {tours.length > 3 ? (
                  <>
                    <h3>{isEn ? 'Featured tours #4–#6' : 'Tour nổi bật #4–#6'}</h3>
                    <div className="sim-public-featured">
                      {tours.slice(3, 6).map((tour, index) => renderSlot(tour, index + 3))}
                    </div>
                  </>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
