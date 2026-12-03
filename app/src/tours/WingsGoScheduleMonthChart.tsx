'use client'

import React from 'react'
import type { SupportedLocaleCode } from '@/utilities/sitePaths'
import type { WingsGoScheduleMedia } from './wingsGoScheduleModel'
import { getWingsGoScheduleCopy } from './wingsGoScheduleCopy'
import { detectFailedImage } from './wingsGoScheduleImage'
import { cn } from '@/utilities/ui'

export type WingsGoScheduleMonthChartProps = {
  months: string[]
  counts: Record<string, number>
  selected?: string
  onSelect?: (month?: string) => void
  locale?: SupportedLocaleCode
  className?: string
  /**
   * Departure counts of the whole snapshot. When given, months with no departure at all
   * collapse into a dashed divider; months emptied only by other filters stay as
   * disabled bars.
   */
  totalCounts?: Record<string, number>
  /** Same-site tour photo shown faintly behind the chart. */
  backdrop?: WingsGoScheduleMedia | null
  /** VN calendar day (YYYY-MM-DD) of the latest current verification. */
  verifiedDay?: string | null
}

// The retail container has 1rem/2rem gutters. From lg the chart takes 7/12 of the grid after its 3.5rem gap.
const backdropSizes = [
  '(min-width: 86rem) 25.5rem',
  '(min-width: 80rem) 24rem',
  '(min-width: 64rem) 20.5rem',
  '(min-width: 48rem) 27.25rem',
  '(min-width: 40rem) 23.5rem',
  'calc(100vw - 2rem - 2px)',
].join(', ')

const formatDayMonthYear = (day?: string | null): string | null => {
  const match = day?.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return match ? `${match[3]}/${match[2]}/${match[1]}` : null
}

const EN_MONTH_ABBRS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

const getMonthIndex = (m: string): number => {
  const [y, mon] = m.split('-').map(Number)
  return y * 12 + mon
}

export const WingsGoScheduleMonthChart: React.FC<WingsGoScheduleMonthChartProps> = ({
  months,
  counts,
  selected,
  onSelect,
  locale = 'vi',
  className,
  totalCounts,
  backdrop,
  verifiedDay,
}) => {
  const isEn = locale === 'en'
  const copy = getWingsGoScheduleCopy(locale)
  const [backdropStates, setBackdropStates] = React.useState<
    Record<string, 'original' | 'failed'>
  >({})
  const variants = backdrop?.variants || []
  const avifSrcSet = variants
    .filter((variant) => variant.format === 'avif')
    .sort((left, right) => left.width - right.width)
    .map((variant) => `${variant.url} ${variant.width}w`)
    .join(', ')
  const webpSrcSet = variants
    .filter((variant) => variant.format === 'webp')
    .sort((left, right) => left.width - right.width)
    .map((variant) => `${variant.url} ${variant.width}w`)
    .join(', ')
  const hasResponsiveBackdrop = Boolean(avifSrcSet || webpSrcSet)
  const backdropState = backdrop ? backdropStates[backdrop.url] : undefined
  const handleBackdropError = () => {
    if (!backdrop?.url) return
    setBackdropStates((previous) => ({
      ...previous,
      [backdrop.url]:
        hasResponsiveBackdrop && previous[backdrop.url] !== 'original' ? 'original' : 'failed',
    }))
  }

  const visibleMonths = totalCounts
    ? months.filter((m) => (totalCounts[m] || 0) > 0 || m === selected)
    : months
  const verifiedLabel = formatDayMonthYear(verifiedDay)

  // Find max count for height scaling (minimum 1 to prevent div by 0)
  const maxCount = Math.max(1, ...visibleMonths.map((m) => counts[m] || 0))

  // Find peak month: highest count; ties broken by earliest month
  let peakMonth: string | null = null
  let peakMax = 0
  for (const m of visibleMonths) {
    const c = counts[m] || 0
    if (c > peakMax) {
      peakMax = c
      peakMonth = m
    }
  }

  return (
    <div
      className={cn(
        'wingsgo-schedule-months-card relative overflow-hidden rounded-[24px] sm:rounded-[28px] border border-border/70 bg-card p-5 sm:p-7 shadow-sm',
        className,
      )}
      data-od-id="month-chart"
    >
      {backdrop?.url && backdropState !== 'failed' ? (
        <span
          aria-hidden="true"
          className="wingsgo-schedule-months-backdrop"
          data-testid="month-chart-backdrop"
        >
          <picture className="block h-full w-full">
            {backdropState !== 'original' && avifSrcSet ? (
              <source
                sizes={backdropSizes}
                srcSet={avifSrcSet}
                type="image/avif"
              />
            ) : null}
            {backdropState !== 'original' && webpSrcSet ? (
              <source
                sizes={backdropSizes}
                srcSet={webpSrcSet}
                type="image/webp"
              />
            ) : null}
            <img
              alt=""
              className="h-full w-full object-cover object-center"
              fetchPriority="high"
              key={backdropState || 'responsive'}
              onError={handleBackdropError}
              ref={detectFailedImage(handleBackdropError)}
              src={backdrop.url}
            />
          </picture>
        </span>
      ) : null}
      <div className="wingsgo-schedule-months-head relative mb-4 sm:mb-5">
        <h2 className="wingsgo-display text-xl sm:text-2xl font-normal leading-tight text-foreground">
          {isEn ? (
            <>
              Departures by <em>month</em>
            </>
          ) : (
            <>
              Số đợt theo <em>tháng</em>
            </>
          )}
        </h2>
      </div>

      <div
        aria-label={copy.chartAriaLabel}
        className="wingsgo-schedule-bars relative grid grid-flow-col auto-cols-[minmax(0,1fr)] items-end gap-1.5 sm:gap-2.5 h-[170px] sm:h-[220px]"
        role="group"
      >
        {visibleMonths.map((m, i, shown) => {
          const count = counts[m] || 0
          const [yStr, monStr] = m.split('-')
          const monNum = parseInt(monStr, 10)
          const curIndex = getMonthIndex(m)
          const prevM = i > 0 ? shown[i - 1] : null
          const prevIndex = prevM ? getMonthIndex(prevM) : null

          const hasEarlierData = shown.slice(0, i).some((pm) => (counts[pm] || 0) > 0)
          const hasLaterData = shown.slice(i + 1).some((nm) => (counts[nm] || 0) > 0)
          const isZeroGap = count === 0 && hasEarlierData && hasLaterData
          const isResumingAfterZeroGap =
            count > 0 &&
            prevM !== null &&
            (counts[prevM] || 0) === 0 &&
            hasEarlierData

          const isGap =
            (prevIndex !== null && curIndex - prevIndex > 1) ||
            isZeroGap ||
            isResumingAfterZeroGap
          const prevYear = prevM ? prevM.split('-')[0] : ''
          const isYearChange = i === 0 || yStr !== prevYear
          const showYear = isYearChange || isGap

          const monLabel = isEn ? EN_MONTH_ABBRS[monNum - 1] : `T${monNum}`
          const monFullName = isEn ? EN_MONTH_ABBRS[monNum - 1] : `${monNum}`
          const isPressed = selected === m
          const isDisabled = count === 0
          const heightPercent = count === 0 ? 0 : Math.max(6, Math.round((count / maxCount) * 100))

          const ariaLabel = copy.chartMonthAria(monFullName, yStr, count)

          return (
            <button
              aria-label={ariaLabel}
              aria-pressed={isPressed}
              className={cn(
                'wingsgo-schedule-bar group flex h-full min-w-0 flex-col justify-end items-stretch gap-1 sm:gap-2 border-0 bg-transparent p-0 outline-none transition-transform focus-visible:ring-2 focus-visible:ring-[var(--site-brand)] focus-visible:ring-offset-2 rounded-lg cursor-pointer disabled:cursor-not-allowed disabled:opacity-40',
                isGap && 'wingsgo-schedule-bar--gap border-l-2 border-dashed border-border/80 pl-1 sm:pl-2',
              )}
              data-month={m}
              data-od-id={`month-bar-${m}`}
              disabled={isDisabled}
              key={m}
              onClick={() => {
                if (isDisabled) return
                onSelect?.(isPressed ? undefined : m)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  if (isDisabled) return
                  onSelect?.(isPressed ? undefined : m)
                }
              }}
              type="button"
            >
              <span
                className={cn(
                  'wingsgo-schedule-bar-num text-[11px] sm:text-xs font-bold text-center leading-none text-foreground transition-colors',
                  isPressed && 'text-[var(--site-brand)] font-extrabold',
                )}
              >
                {count}
              </span>
              <span
                className={cn(
                  'wingsgo-schedule-bar-fill block w-full rounded-t-md sm:rounded-t-lg rounded-b-[3px] bg-[color-mix(in_oklch,var(--site-brand)_14%,white)] transition-all duration-200 group-hover:bg-[var(--site-brand)]/70',
                  isPressed && 'bg-[var(--site-brand)] shadow-sm',
                  isDisabled && 'bg-muted/40',
                )}
                style={{ height: `${heightPercent}%` }}
              />
              <span
                className={cn(
                  'wingsgo-schedule-bar-label text-[10.5px] sm:text-xs text-muted-foreground text-center leading-tight whitespace-nowrap transition-colors',
                  isPressed && 'text-foreground font-semibold',
                )}
              >
                {monLabel}
                <small className="block text-[9.5px] sm:text-[10px] text-muted-foreground/75 leading-none mt-0.5">
                  {showYear ? yStr : '\u00A0'}
                </small>
              </span>
            </button>
          )
        })}
      </div>

      <div className="wingsgo-schedule-months-foot relative mt-4 pt-3.5 border-t border-border/70 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1 sm:gap-3 text-xs sm:text-sm text-muted-foreground">
        <span className="wingsgo-schedule-peak">
          {peakMonth && peakMax > 0 ? (
            <>
              {copy.chartPeakLabel}{' '}
              <strong className="font-semibold text-foreground">
                {copy.chartPeakMonthName(
                  isEn
                    ? EN_MONTH_ABBRS[parseInt(peakMonth.split('-')[1], 10) - 1]
                    : `${parseInt(peakMonth.split('-')[1], 10)}`,
                  peakMonth.split('-')[0],
                )}
              </strong>{' '}
              {copy.chartPeakCount(peakMax)}
            </>
          ) : (
            copy.chartNoData
          )}
        </span>
        {verifiedLabel ? (
          <span className="wingsgo-schedule-months-updated">{copy.heroVerifiedLabel(verifiedLabel)}</span>
        ) : null}
      </div>
    </div>
  )
}
