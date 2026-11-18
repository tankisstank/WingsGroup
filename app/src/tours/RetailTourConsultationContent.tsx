'use client'

import React, { useEffect, useState } from 'react'

import type { SupportedLocaleCode } from '@/utilities/sitePaths'
import { formatTourDate, formatTourPrice } from './utils'

export type RetailTourConsultationContentProps = {
  activeCity: string
  dialogRef?: React.RefObject<HTMLDialogElement | null>
  guestCount: number
  isOpen?: boolean
  isPrivateTour: boolean
  isSellable: boolean
  locale?: SupportedLocaleCode
  selectedDeparture?: Record<string, any> | null
  tour: Record<string, any>
}

export const RetailTourConsultationContent: React.FC<RetailTourConsultationContentProps> = ({
  activeCity,
  dialogRef,
  guestCount,
  isOpen = true,
  isPrivateTour,
  isSellable,
  locale = 'vi',
  selectedDeparture,
  tour,
}) => {
  const [copied, setCopied] = useState(false)

  // Reset copied status when dialog opens
  useEffect(() => {
    if (isOpen) {
      setCopied(false)
    }
  }, [isOpen])

  // Derive snapshot strings
  const departureCity = isPrivateTour
    ? 'Linh hoạt theo yêu cầu'
    : selectedDeparture?.departureCity || (activeCity !== 'all' ? activeCity : 'Linh hoạt')

  const departureDateText = isPrivateTour
    ? 'Tour riêng thiết kế theo lịch hẹn'
    : selectedDeparture?.departureDate
      ? formatTourDate(selectedDeparture.departureDate, locale) || selectedDeparture.departureDate
      : 'Chưa chọn ngày cụ thể'

  const tourTypeText = isPrivateTour ? 'Tour riêng thiết kế' : 'Tour ghép đoàn'

  const priceText = isSellable
    ? `${formatTourPrice(selectedDeparture?.priceFrom, selectedDeparture?.currency)} / khách`
    : 'Liên hệ tư vấn'

  // Clipboard text
  const clipboardSummary = [
    `[YÊU CẦU TƯ VẤN TOUR WINGSGO]`,
    `• Tour: ${tour.title || 'Tour du lịch'}`,
    `• Nơi khởi hành: ${departureCity}`,
    `• Ngày đi: ${departureDateText}`,
    `• Số lượng khách: ${guestCount} khách`,
    `• Hình thức: ${tourTypeText}`,
    `• Đơn giá niêm yết tham khảo: ${priceText}`,
  ].join('\n')

  const handleCopy = async () => {
    let succeeded = false
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(clipboardSummary)
        succeeded = true
      }
    } catch {
      // Clipboard API might reject in environments without focus/permission; fallback below
    }

    if (!succeeded && typeof document !== 'undefined') {
      let textarea: HTMLTextAreaElement | null = null
      try {
        textarea = document.createElement('textarea')
        textarea.value = clipboardSummary
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        textarea.setAttribute('aria-hidden', 'true')
        const container = dialogRef?.current || document.body
        container.appendChild(textarea)
        textarea.focus()
        textarea.select()
        succeeded = document.execCommand('copy')
      } catch {
        succeeded = false
      } finally {
        if (textarea && textarea.parentNode) {
          textarea.parentNode.removeChild(textarea)
        }
      }
    }

    if (succeeded) {
      setCopied(true)
      setTimeout(() => setCopied(false), 3000)
    }
  }

  return (
    <>
      {/* Snapshot Card */}
      <div
        className="mt-4 rounded-[20px] border border-border/70 bg-muted/20 p-4 space-y-2.5 text-xs sm:text-sm"
        data-od-id="consultation-snapshot"
      >
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground shrink-0">Tour:</span>
          <span className="font-semibold text-right text-foreground line-clamp-2">
            {tour.title}
          </span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground shrink-0">Nơi khởi hành:</span>
          <span className="font-medium text-foreground">{departureCity}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground shrink-0">Ngày đi:</span>
          <span className="font-medium text-foreground">{departureDateText}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground shrink-0">Số lượng khách:</span>
          <span className="font-medium text-foreground">{guestCount} khách</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-muted-foreground shrink-0">Hình thức:</span>
          <span className="font-medium text-foreground">{tourTypeText}</span>
        </div>
        <div className="flex justify-between gap-3 border-t border-border/60 pt-2">
          <span className="text-muted-foreground shrink-0">Đơn giá niêm yết:</span>
          <span className="font-bold text-[var(--site-brand)]">{priceText}</span>
        </div>
      </div>

      {/* Copy Action */}
      <div className="mt-4 space-y-2">
        <button
          className="flex w-full min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--site-brand)] bg-[var(--site-brand)]/10 px-4 text-sm font-semibold text-[var(--site-brand)] transition hover:bg-[var(--site-brand)]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)]"
          data-od-id="consultation-copy-btn"
          onClick={handleCopy}
          type="button"
        >
          {copied ? (
            <>
              <span aria-hidden="true">✓</span>
              <span>Đã sao chép yêu cầu tour!</span>
            </>
          ) : (
            <>
              <span aria-hidden="true">📋</span>
              <span>Sao chép thông tin nhu cầu</span>
            </>
          )}
        </button>

        {copied ? (
          <p
            className="rounded-lg bg-emerald-500/10 px-3 py-1.5 text-center text-xs font-medium text-emerald-600 dark:text-emerald-400"
            data-od-id="consultation-copy-success"
          >
            Đã sao chép thông tin vào bộ nhớ tạm. Bạn có thể dán vào Zalo hoặc Fanpage!
          </p>
        ) : (
          <p className="text-[11px] text-muted-foreground text-center">
            Sao chép để gửi nhanh qua Zalo / Hotline. Thao tác này không thay thế xác nhận giữ chỗ.
          </p>
        )}
      </div>

    </>
  )
}

export default RetailTourConsultationContent
