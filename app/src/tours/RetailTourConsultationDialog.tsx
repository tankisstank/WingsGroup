'use client'

import React, { useEffect, useRef, useState } from 'react'

import type { SupportedLocaleCode } from '@/utilities/sitePaths'
import type { HotlineItem } from '@/utilities/siteHotlines'
import { formatHotlineDisplay, resolveSiteHotlines } from '@/utilities/siteHotlines'
import { getSharedZaloCTA } from '@/utilities/sharedConsultationChannels'
import { SiteLink } from '@/components/SiteLink'
import type { TourEnquiryIntent } from './enquiryContext'
import { useTourDepartureSelection } from './TourDepartureSelectionContext'
import { canHoldSeat, getTourInquiryPath } from './utils'
import type { RetailTourConsultationContentProps } from './RetailTourConsultationContent'

export type RetailTourConsultationDialogProps = {
  hotlines?: HotlineItem[]
  isOpen: boolean
  locale?: SupportedLocaleCode
  nextDeparture?: Record<string, any> | null
  onClose: () => void
  siteCode?: null | string
  tour: Record<string, any>
}

type ContentComponentType = React.ComponentType<RetailTourConsultationContentProps>

export const RetailTourConsultationDialog: React.FC<RetailTourConsultationDialogProps> = ({
  hotlines,
  isOpen,
  locale = 'vi',
  nextDeparture: nextDepartureProp,
  onClose,
  siteCode,
  tour,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const triggerElementRef = useRef<Element | null>(null)
  const [ContentComponent, setContentComponent] = useState<ContentComponentType | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  const resolvedHotlines =
    hotlines !== undefined ? hotlines : resolveSiteHotlines(undefined, siteCode || 'wings-go')
  const sharedZalo = getSharedZaloCTA(siteCode || 'wings-go', locale)

  const context = useTourDepartureSelection()
  const isPrivateTour = Boolean(context?.isPrivateTour)
  const selectedDeparture = isPrivateTour
    ? null
    : context
      ? context.selectedDeparture
      : nextDepartureProp

  const guestCount = context?.guestCount ?? 2
  const activeCity = context?.selectedCity || 'all'

  // Derive sellable status for Honest Commerce price display
  const nextDepDate = selectedDeparture?.departureDate ? new Date(selectedDeparture.departureDate) : null
  const now = new Date(context?.hydrationTime ?? Date.now())
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const hasFutureDeparture = Boolean(
    !isPrivateTour &&
      selectedDeparture &&
      nextDepDate &&
      !Number.isNaN(nextDepDate.getTime()) &&
      new Date(Date.UTC(nextDepDate.getUTCFullYear(), nextDepDate.getUTCMonth(), nextDepDate.getUTCDate())).getTime() >= todayUtc.getTime(),
  )
  const isSoldOut = selectedDeparture?.availabilityStatus === 'sold-out'
  const commerceVerified = Boolean(selectedDeparture?.commerceVerified)
  const isWingsGo = !siteCode || siteCode === 'wings-go' || siteCode === 'wingsgo'
  const isSellable = !isPrivateTour && (isWingsGo
    ? canHoldSeat(selectedDeparture, now)
    : hasFutureDeparture && !isSoldOut && commerceVerified)

  // Preserve configured commerce intent instead of unconditionally upgrading to hold-seat
  const configuredIntent: TourEnquiryIntent =
    (tour?.bcfg?.ctaStyle as TourEnquiryIntent) || 'hold-seat'
  const effectiveIntent: TourEnquiryIntent = isPrivateTour
    ? 'request-quote'
    : isSellable
      ? configuredIntent
      : 'inquiry'

  // Canonical form URL
  const canonicalInquiryHref = getTourInquiryPath({
    departureDate: !isPrivateTour && selectedDeparture?.departureDate ? selectedDeparture.departureDate : undefined,
    departureId: !isPrivateTour && selectedDeparture?.id ? selectedDeparture.id : undefined,
    discoveryContext: tour.discoveryContext,
    guests: guestCount,
    intent: effectiveIntent,
    siteCode,
    source: 'retail-modal',
    tourId: tour.id,
    tourSlug: tour.slug,
    tourTitle: tour.title,
  })

  // Dialog open/close lifecycle and focus management
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen) {
      triggerElementRef.current = document.activeElement
      if (!dialog.open) {
        dialog.showModal()
      }
    } else {
      if (dialog.open) {
        dialog.close()
      }
      if (triggerElementRef.current instanceof HTMLElement) {
        triggerElementRef.current.focus()
      }
    }
  }, [isOpen])

  // Lazy load body module on-demand when open
  useEffect(() => {
    if (!isOpen || ContentComponent) {
      return
    }

    let cancelled = false
    setLoadError(false)

    import('./RetailTourConsultationContent')
      .then((module) => {
        if (!cancelled) {
          const Component = module.RetailTourConsultationContent || module.default
          setContentComponent(() => Component)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(true)
        }
      })

    return () => {
      cancelled = true
    }
  }, [isOpen, ContentComponent, retryCount])

  return (
    <dialog
      aria-labelledby="consultation-dialog-title"
      aria-modal="true"
      className="backdrop:bg-black/60 backdrop:backdrop-blur-sm fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-[24px] border border-border/80 bg-card p-6 text-foreground shadow-2xl focus:outline-none"
      data-od-id="tour-consultation-dialog"
      onClick={(e) => {
        const dialog = dialogRef.current
        if (dialog && e.target === dialog) {
          const rect = dialog.getBoundingClientRect()
          const isInDialog = (
            rect.top <= e.clientY &&
            e.clientY <= rect.top + rect.height &&
            rect.left <= e.clientX &&
            e.clientX <= rect.left + rect.width
          )
          if (!isInDialog) {
            onClose()
          }
        }
      }}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      ref={dialogRef}
    >
      {isOpen ? (
        <>
          {/* Header remains mounted in shell */}
          <div className="flex items-start justify-between border-b border-border/60 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--site-brand)]">
                Tư vấn trực tiếp
              </p>
              <h2 className="mt-1 text-lg font-bold text-foreground sm:text-xl" id="consultation-dialog-title">
                Yêu cầu tư vấn nhanh
              </h2>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                Xem lại thông tin tour đã chọn và chọn phương thức kết nối thuận tiện nhất.
              </p>
            </div>
            <button
              aria-label="Đóng hộp thoại tư vấn"
              className="ml-3 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition hover:bg-muted/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)]"
              data-od-id="consultation-close-btn"
              onClick={onClose}
              ref={closeButtonRef}
              type="button"
            >
              ✕
            </button>
          </div>

          {/* Body below header: loaded content / error / loading */}
          {ContentComponent ? (
            <ContentComponent
              dialogRef={dialogRef}
              activeCity={activeCity}
              guestCount={guestCount}
              isOpen={isOpen}
              isPrivateTour={isPrivateTour}
              isSellable={isSellable}
              locale={locale}
              selectedDeparture={selectedDeparture}
              tour={tour}
            />
          ) : loadError ? (
            <div
              className="py-8 text-center space-y-4"
              data-od-id="consultation-error-state"
              role="alert"
            >
              <p className="text-sm text-destructive">
                Không thể tải nội dung tư vấn. Vui lòng kiểm tra kết nối mạng và thử lại.
              </p>
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[var(--site-brand)] px-5 text-sm font-semibold text-white transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)]"
                data-od-id="consultation-retry-btn"
                onClick={() => {
                  closeButtonRef.current?.focus()
                  setRetryCount((prev) => prev + 1)
                }}
                type="button"
              >
                Thử lại
              </button>
            </div>
          ) : (
            <div
              aria-live="polite"
              className="py-12 flex flex-col items-center justify-center gap-3 text-muted-foreground"
              data-od-id="consultation-loading-state"
              role="status"
            >
              <span className="text-sm">Đang tải thông tin tư vấn...</span>
            </div>
          )}

          {/* Contact Channels */}
          <div className="mt-4 border-t border-border/60 pt-4" data-od-id="consultation-channels">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground mb-2.5">
              Kênh liên hệ trực tiếp
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {resolvedHotlines.map((item, idx) => (
                <a
                  key={item.normalized}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground no-underline transition hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)] sm:text-sm"
                  {...(idx === 0 ? { 'data-od-id': 'consultation-hotline-btn' } : {})}
                  href={item.href}
                >
                  <span aria-hidden="true">📞</span>
                  <span>
                    {item.label
                      ? `${item.label}: ${formatHotlineDisplay(item.normalized)}`
                      : formatHotlineDisplay(item.normalized)}
                  </span>
                </a>
              ))}
              <a
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground no-underline transition hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)] sm:text-sm"
                data-od-id="consultation-zalo-btn"
                href={sharedZalo?.href || 'https://zalo.me/4142059657526524531'}
                rel="noopener noreferrer"
                target="_blank"
              >
                <span aria-hidden="true">💬</span>
                <span>{sharedZalo?.label || 'Zalo OA'}</span>
              </a>
            </div>
          </div>

          {/* Canonical Form CTA */}
          <div className="mt-4 border-t border-border/60 pt-4">
            <SiteLink
              className="flex w-full min-h-12 items-center justify-center rounded-xl bg-[var(--site-brand)] px-5 text-sm font-bold text-white no-underline shadow-sm transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)]"
              data-od-id="consultation-form-cta"
              href={canonicalInquiryHref}
            >
              Tiếp tục gửi qua Form tư vấn trực tuyến →
            </SiteLink>
          </div>
        </>
      ) : null}
    </dialog>
  )
}

export default RetailTourConsultationDialog
