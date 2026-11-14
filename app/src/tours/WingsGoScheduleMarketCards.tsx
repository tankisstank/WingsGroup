'use client'

import React, { useState } from 'react'
import type { SupportedLocaleCode } from '@/utilities/sitePaths'
import type {
  WingsGoScheduleMarketCard,
  WingsGoScheduleRow,
  WingsGoScheduleTour,
} from './wingsGoScheduleModel'
import { detectFailedImage } from './wingsGoScheduleImage'
import { getWingsGoScheduleCopy } from './wingsGoScheduleCopy'
import { formatShortTourPrice } from './wingsGoDisplay'
import { formatTourPrice } from './utils'
import { PromotionBadge } from './PromotionPrice'
import { scrollToScheduleList } from './wingsGoScheduleScroll'
import { cn } from '@/utilities/ui'

export type WingsGoScheduleMarketCardsProps = {
  cards: WingsGoScheduleMarketCard[]
  rows: WingsGoScheduleRow[]
  tours: Record<string, WingsGoScheduleTour>
  selected?: string
  onSelect?: (market?: string) => void
  locale?: SupportedLocaleCode
  className?: string
}

const formatDMY = (dateStr?: null | string): null | string => {
  if (!dateStr) return null
  const parts = dateStr.split('-')
  if (parts.length !== 3) return null
  const [year, month, day] = parts
  return `${day}/${month}/${year}`
}

export const WingsGoScheduleMarketCards: React.FC<WingsGoScheduleMarketCardsProps> = ({
  cards,
  rows,
  tours,
  selected,
  onSelect,
  locale = 'vi',
  className,
}) => {
  const isEn = locale === 'en'
  const copy = getWingsGoScheduleCopy(locale)
  const [imageStates, setImageStates] = useState<Record<string, 'original' | 'failed'>>({})
  const displayCards = cards.slice(0, 3)

  if (displayCards.length === 0) {
    return null
  }

  return (
    <section
      className={cn('wingsgo-schedule-market-section py-6 sm:py-8', className)}
      data-od-id="market-spotlight"
      id="markets"
    >
      <div className="wingsgo-schedule-section-head mb-5 sm:mb-7">
        <p className="wingsgo-eyebrow mb-2 sm:mb-3">
          {copy.marketSectionKicker}
        </p>
        <h2 className="wingsgo-display text-2xl sm:text-3xl lg:text-4xl font-normal text-foreground">
          {isEn ? (
            <>
              Featured departures by <em>market</em>
            </>
          ) : (
            <>
              Đợt nổi bật theo <em>thị trường</em>
            </>
          )}
        </h2>
      </div>

      <div className="wingsgo-schedule-spotlight flex sm:grid sm:grid-cols-3 gap-4 sm:gap-5 overflow-x-auto sm:overflow-visible pb-3 sm:pb-0 scrollbar-none snap-x snap-mandatory">
        {displayCards.map((card) => {
          const tour = tours[card.tourId]
          const row = rows.find((r) => r.id === card.rowId)
          const isPressed = selected === card.market
          const hasHot = Boolean(tour?.hasHot)
          const hotBadge = tour?.badges?.find((b) => b.kind === 'hot')
          const cornerStickers =
            tour?.badges?.filter(
              (b) => b.kind === 'specialized' || b.kind === 'vip',
            ) || []
          const promoBadge = row?.promoLabel
          const hasBadges = cornerStickers.length > 0 || Boolean(promoBadge)
          const departureFormatted = formatDMY(row?.departureDay)
          const priceValue = row?.price?.value
          const currency = row?.price?.currency || 'VND'
          const cardDisplayTitle = tour?.routeTitle || tour?.title || card.label
          const cardFullTitle = tour?.title || cardDisplayTitle
          const hasDistinctTitle = Boolean(
            tour?.title && tour.routeTitle && tour.title !== tour.routeTitle,
          )
          const imageKey = `${card.market}:${tour?.media?.url || ''}`
          const imageState = imageStates[imageKey]
          const hasImgError = imageState === 'failed'
          const variants = tour?.media?.variants || []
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
          const hasResponsiveMedia = Boolean(avifSrcSet || webpSrcSet)
          const handleImageError = () => {
            setImageStates((previous) => ({
              ...previous,
              [imageKey]:
                hasResponsiveMedia && previous[imageKey] !== 'original'
                  ? 'original'
                  : 'failed',
            }))
          }

          return (
            <article
              className={cn(
                'wingsgo-schedule-market-card group',
                hasHot ? 'hot-rainbow-card border-transparent' : 'overflow-hidden',
                isPressed && 'wingsgo-schedule-market-card--selected',
              )}
              data-has-hot={hasHot ? 'true' : undefined}
              data-market={card.market}
              data-od-id={`spotlight-${card.market}`}
              key={card.market}
              onClick={() => {
                const nextMarket = isPressed ? undefined : card.market
                onSelect?.(nextMarket)
                scrollToScheduleList('wingsgo-schedule-list')
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  const nextMarket = isPressed ? undefined : card.market
                  onSelect?.(nextMarket)
                  scrollToScheduleList('wingsgo-schedule-list')
                }
              }}
              aria-pressed={isPressed}
            >
              {hasHot ? (
                <span className="sr-only">
                  {hotBadge?.label || copy.marketCardHotBadge}
                </span>
              ) : null}

              {/* Media banner */}
              <div className="wingsgo-schedule-market-media">
                {hasBadges ? (
                  <div className="absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2 pointer-events-none">
                    {cornerStickers.length > 0 ? (
                      <div
                        className={cn(
                          'flex flex-col items-start gap-1.5 min-w-0',
                          promoBadge ? 'max-w-[calc(100%-110px)]' : 'max-w-full',
                        )}
                        data-editorial-stickers="true"
                      >
                        {cornerStickers.map((sticker, idx) => (
                          <span
                            className={cn(
                              'inline-flex max-w-full items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide shadow-sm backdrop-blur-[2px] truncate',
                              sticker.kind === 'vip'
                                ? 'bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-500 text-slate-950 uppercase tracking-wider font-extrabold shadow-amber-500/20'
                                : 'bg-slate-900/90 text-white dark:bg-slate-100/95 dark:text-slate-900',
                            )}
                            key={`${sticker.kind}-${idx}`}
                          >
                            {sticker.label}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div />
                    )}
                    {promoBadge ? (
                      <span className="flex justify-end shrink-0 max-w-[50%]">
                        <PromotionBadge label={promoBadge} />
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {tour?.media?.url && !hasImgError ? (
                  <picture className="absolute inset-0 block h-full w-full">
                    {imageState !== 'original' && avifSrcSet ? (
                      <source
                        sizes="(min-width: 640px) 33vw, 82vw"
                        srcSet={avifSrcSet}
                        type="image/avif"
                      />
                    ) : null}
                    {imageState !== 'original' && webpSrcSet ? (
                      <source
                        sizes="(min-width: 640px) 33vw, 82vw"
                        srcSet={webpSrcSet}
                        type="image/webp"
                      />
                    ) : null}
                    <img
                      alt={tour.media.alt || cardFullTitle}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      key={imageState || 'responsive'}
                      loading="lazy"
                      onError={handleImageError}
                      ref={detectFailedImage(handleImageError)}
                      src={tour.media.url}
                    />
                  </picture>
                ) : (
                  <div
                    aria-label={copy.imageComingSoon(cardFullTitle)}
                    className="flex h-full items-center justify-center bg-[linear-gradient(135deg,color-mix(in_oklch,var(--site-brand)_18%,transparent),color-mix(in_oklch,var(--site-accent)_16%,transparent))] px-6 text-center text-sm font-semibold text-foreground/70"
                    role="img"
                  >
                    {copy.imageComingSoonFallback}
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />

                <div className="absolute left-4 bottom-3 z-10 text-white">
                  <strong className="block font-['WingsGo_Display',Georgia,serif] text-2xl sm:text-3xl font-semibold leading-tight text-white drop-shadow-sm">
                    {card.label}
                  </strong>
                  <span className="text-xs text-white/90">
                    {copy.marketCardDepartureCount(card.departureCount)}
                  </span>
                </div>
              </div>

              {/* Body */}
              <div className="wingsgo-schedule-market-body">
                <div className="space-y-1.5">
                  {departureFormatted ? (
                    <small className="block text-xs font-semibold tracking-wider uppercase text-muted-foreground">
                      {copy.marketCardDeparting(departureFormatted)}
                    </small>
                  ) : null}
                  <b
                    className="block text-sm sm:text-base font-semibold leading-snug text-foreground line-clamp-2"
                    title={hasDistinctTitle ? cardFullTitle : undefined}
                  >
                    {cardDisplayTitle}
                  </b>
                </div>

                <div className="wingsgo-schedule-market-footer">
                  <span>{row?.airline?.label || '\u00A0'}</span>
                  {typeof priceValue === 'number' && priceValue > 0 ? (
                    <span>
                      {isEn ? 'From ' : 'Giá từ '}
                      <strong className="text-sm sm:text-base font-bold text-foreground">
                        {currency === 'USD'
                          ? formatTourPrice(priceValue, 'USD')
                          : formatShortTourPrice(priceValue, isEn ? 'en' : 'vi')}
                      </strong>
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-muted-foreground">
                      {copy.marketCardNoPrice}
                    </span>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
