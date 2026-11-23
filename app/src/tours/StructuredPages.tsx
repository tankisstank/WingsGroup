import { cn } from '@/utilities/ui'
import { Media } from '@/components/Media'
import { SiteLink } from '@/components/SiteLink'
import type { WingsGoScheduleSnapshot } from './wingsGoScheduleModel'
import { WingsGoScheduleBrowser } from './WingsGoScheduleBrowser'
import { WingsGoScheduleAssurance } from './WingsGoScheduleAssurance'
import { ScheduleInteractiveDepartures } from './ScheduleInteractiveDepartures'
import { normalizeGovernedTourPrice } from './currency'
import type { DepartureCardViewModel, SchedulePageViewModel, TourCardViewModel } from './types'
import {
  formatTourDate,
  canHoldSeat as canHoldSeatDeparture,
  formatTourPrice,
  getAvailabilityLabel,
  getContactPath,
  getFutureDepartures,
  getMarketConfig,
  getPriorityMarketDeparture,
  getTourInquiryPath,
  getTourPath,
} from './utils'
import type { SupportedLocaleCode } from '@/utilities/sitePaths'
import { getSharedZaloCTA } from '@/utilities/sharedConsultationChannels'
import type { HotlineItem } from '@/utilities/siteHotlines'
import { formatHotlineDisplay, resolveSiteHotlines } from '@/utilities/siteHotlines'
import { PromotionBadge, PromotionPrice } from './PromotionPrice'
import { asArray, Panel, getBadgeGroups, SectionHeading, asDoc } from './tourPagePresentation'

export { RetailDecisionRail, TourDetailPage, type TourDetailPresentation } from './TourDetailPage'

const getMarketTourBadges = (tour: Record<string, any>) => {
  const governedBadges = asArray<Record<string, any>>(tour.marketCard?.badges)
    .map((badge) => String(badge.label || '').trim())
    .filter(Boolean)

  if (governedBadges.length > 0) {
    return Array.from(new Set(governedBadges)).slice(0, 3)
  }

  const explicitBadges = getBadgeGroups(asArray<Record<string, any>>(tour.badges))
  const fallbackBadges = [
    ...explicitBadges.suitable,
    ...explicitBadges.themes,
    ...explicitBadges.trust,
  ].filter(Boolean)

  return Array.from(new Set(fallbackBadges)).slice(0, 3)
}

const DepartureStrip = ({
  departures,
  locale,
}: {
  departures: DepartureCardViewModel[]
  locale: SupportedLocaleCode
}) => {
  const items = departures.slice(0, 6)

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {items.map((departure) => {
        const product = asDoc<Record<string, any>>(departure.tourProduct)
        const canHoldSeat = canHoldSeatDeparture(departure)

        return (
          <article
            className="group relative rounded-[28px] border border-border/70 bg-card/95 p-5 shadow-sm transition-[transform,box-shadow,border-color,background-color] duration-200 hover:-translate-y-1 hover:border-[color:var(--site-accent)]/40 hover:bg-background hover:shadow-[0_20px_52px_color-mix(in_oklch,var(--site-brand)_14%,transparent)]"
            key={departure.id}
          >
            <div>
              {product?.slug ? (
                <SiteLink
                  className="text-sm font-semibold text-foreground no-underline transition-colors duration-200 hover:text-[var(--site-brand)] group-hover:text-[var(--site-brand)]"
                  href={getTourPath(product.slug)}
                >
                  {product.title || 'Tour'}
                </SiteLink>
              ) : (
                <p className="text-sm font-semibold text-foreground">{product?.title || 'Tour'}</p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">
                {[formatTourDate(departure.departureDate, locale), departure.airline]
                  .filter(Boolean)
                  .join(' • ')}
              </p>
              <p className="mt-4 text-2xl font-semibold text-foreground transition-colors duration-200 group-hover:text-[var(--site-brand)]">
                {canHoldSeat ? (
                  <PromotionPrice
                    contactLabel={locale === 'en' ? 'Contact us' : 'Liên hệ'}
                    currency={departure.currency}
                    originalPrice={departure.originalPrice}
                    price={departure.priceFrom}
                  />
                ) : (
                  formatTourPrice(departure.priceFrom, departure.currency) || 'Liên hệ'
                )}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                  {departure.availabilityBadge ||
                    getAvailabilityLabel(departure.availabilityStatus, locale)}
                </span>
                {canHoldSeat ? (
                  <PromotionBadge label={departure.promoLabel} />
                ) : null}
              </div>
              <div className="mt-5 flex gap-3">
                <SiteLink
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--site-brand)] px-4 text-sm font-semibold text-white no-underline transition-[transform,box-shadow,background-color] duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_color-mix(in_oklch,var(--site-brand)_18%,transparent)]"
                  href={getTourInquiryPath({
                    departureId: departure.id,
                    intent: canHoldSeat ? 'hold-seat' : 'inquiry',
                    source: 'departure-strip',
                    tourId: product?.id,
                    tourSlug: product?.slug,
                  })}
                >
                  {canHoldSeat
                    ? departure.ctaLabelOverride || (locale === 'en' ? 'Hold a seat' : 'Giữ chỗ')
                    : locale === 'en' ? 'Request consultation' : 'Liên hệ tư vấn'}
                </SiteLink>
                {product?.slug ? (
                  <SiteLink
                    className="inline-flex min-h-11 items-center justify-center rounded-full border border-border px-4 text-sm font-semibold no-underline transition-[transform,color,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--site-brand)]/30 hover:bg-[var(--site-brand)]/6 hover:text-[var(--site-brand)] hover:shadow-[0_12px_28px_color-mix(in_oklch,var(--site-brand)_10%,transparent)]"
                    href={getTourPath(product.slug)}
                  >
                    Xem tour
                  </SiteLink>
                ) : null}
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export const TourMarketPage = ({
  departures,
  locale,
  marketKey,
  tours,
}: {
  departures: DepartureCardViewModel[]
  locale: 'en' | 'vi'
  marketKey: string
  tours: TourCardViewModel[]
}) => {
  const market = getMarketConfig(marketKey)

  return (
    <div className="container space-y-8">
      <Panel>
        <SectionHeading
          eyebrow="Thị trường outbound"
          level="h1"
          title={market?.heading || 'Tour outbound'}
          description="Các line tour được tổ chức theo thị trường để khách so sánh route, mức giá và nhịp khởi hành trước khi đi vào từng tour detail."
        />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tours.map((tour) => {
            const tourBadges = getMarketTourBadges(tour)
            const departure = tour.nextDeparture
            const editorialBadges = tour.editorialBadges || []
            const hasHot = Boolean(tour.hasHotEditorialBadge)
            const hotBadge = editorialBadges.find((b: any) => b.kind === 'hot')
            const cornerStickers = editorialBadges.filter(
              (b: any) => b.kind === 'specialized' || b.kind === 'vip',
            )
            const canPromote = Boolean(
              departure?.commerceVerified === true &&
              departure.availabilityStatus !== 'sold-out' &&
              getFutureDepartures([departure]).length > 0 &&
              normalizeGovernedTourPrice({ currency: departure.currency, value: departure.priceFrom }),
            )

            return (
              <article
                className={cn(
                  'group relative rounded-[24px] border border-border/60 bg-background p-5 shadow-sm transition-[transform,box-shadow,border-color,background-color] duration-200 hover:-translate-y-1 hover:border-[color:var(--site-accent)]/40 hover:bg-card hover:shadow-[0_18px_46px_color-mix(in_oklch,var(--site-brand)_14%,transparent)]',
                  hasHot && 'hot-rainbow-card border-transparent',
                )}
                data-has-hot={hasHot ? 'true' : undefined}
                key={tour.id}
              >
                {hasHot && hotBadge?.label ? (
                  <span className="sr-only">{hotBadge.label}</span>
                ) : null}
                <div className="relative z-10">
                  <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-[20px] bg-muted">
                    <Media
                      fill
                      imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      pictureClassName="absolute inset-0"
                      resource={tour.heroMedia || asArray(tour.gallery)[0] || null}
                      size="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 400px"
                    />
                    {cornerStickers.length > 0 || canPromote ? (
                      <div className="absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2 pointer-events-none">
                        {cornerStickers.length > 0 ? (
                          <div
                            className={cn(
                              'flex flex-col items-start gap-1.5 min-w-0',
                              canPromote ? 'max-w-[calc(100%-110px)]' : 'max-w-full',
                            )}
                            data-editorial-stickers="true"
                          >
                            {cornerStickers.map((sticker: any, idx: number) => (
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
                        ) : <div />}
                        {canPromote ? (
                          <div className="flex justify-end shrink-0 max-w-[50%]">
                            <PromotionBadge label={departure?.promoLabel} />
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/35 via-black/10 to-transparent p-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/90">
                        {tour.hasFutureDepartures === false
                          ? 'Đang cập nhật đợt mới'
                          : tour.departureCount
                            ? `${tour.departureCount} đợt đang mở bán`
                            : 'Line tour đang bán'}
                      </p>
                    </div>
                  </div>
                  {tourBadges.length > 0 ? (
                    <div className="mb-4 flex flex-wrap gap-2">
                      {tourBadges.map((badge) => (
                        <span
                          className="rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground transition-colors duration-200 group-hover:border-[var(--site-brand)]/20 group-hover:text-[var(--site-brand)]"
                          key={badge}
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {tour.slug ? (
                    <SiteLink
                      className="text-lg font-semibold text-foreground no-underline transition-colors duration-200 group-hover:text-[var(--site-brand)]"
                      href={getTourPath(tour.slug)}
                    >
                      {tour.title}
                    </SiteLink>
                  ) : (
                    <p className="text-lg font-semibold text-foreground transition-colors duration-200 group-hover:text-[var(--site-brand)]">
                      {tour.title}
                    </p>
                  )}
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">{tour.summary}</p>
                  <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                    <p className="text-2xl font-semibold text-foreground transition-colors duration-200 group-hover:text-[var(--site-brand)]">
                      {canPromote ? (
                        <PromotionPrice
                          contactLabel={locale === 'en' ? 'Contact us' : 'Liên hệ'}
                          currency={departure?.currency}
                          originalPrice={departure?.originalPrice}
                          price={departure?.priceFrom}
                        />
                      ) : (locale === 'en' ? 'Contact us' : 'Liên hệ')}
                    </p>
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-200 group-hover:text-[var(--site-brand)]">
                      {locale === 'en' ? 'Selected departure' : 'Giá theo đợt'}
                    </span>
                  </div>
                  {tour.nextDeparture ? (
                    <div className="mt-3 rounded-[18px] border border-border/60 bg-muted/25 px-4 py-3 transition-colors duration-200 group-hover:border-[var(--site-brand)]/18 group-hover:bg-[var(--site-brand)]/4">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        {tour.hasFutureDepartures === false
                          ? 'Đang cập nhật đợt mới'
                          : 'Đợt gần nhất'}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-foreground">
                        {tour.hasFutureDepartures === false
                          ? 'Liên hệ để nhận lịch khởi hành sắp mở'
                          : [
                              formatTourDate(tour.nextDeparture.departureDate, locale),
                              tour.nextDeparture.airline,
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                      </p>
                    </div>
                  ) : null}
                  {tour.slug ? (
                    <div className="mt-5 flex flex-wrap gap-3">
                      <SiteLink
                        className="inline-flex min-h-11 items-center justify-center rounded-full border border-border px-4 text-sm font-semibold no-underline transition-[transform,color,border-color,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[var(--site-brand)]/30 hover:bg-[var(--site-brand)]/6 hover:text-[var(--site-brand)] hover:shadow-[0_12px_28px_color-mix(in_oklch,var(--site-brand)_10%,transparent)]"
                        href={getTourPath(tour.slug)}
                      >
                        Xem chi tiết tour
                      </SiteLink>
                      <SiteLink
                        className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--site-brand)] px-4 text-sm font-semibold text-white no-underline transition-[transform,box-shadow,background-color] duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_color-mix(in_oklch,var(--site-brand)_18%,transparent)]"
                        href={
                          tour.nextDeparture
                            ? `${getTourPath(tour.slug)}#departures`
                            : getTourPath(tour.slug)
                        }
                      >
                        {tour.nextDeparture ? 'Xem lịch đi gần nhất' : 'Xem đợt đi'}
                      </SiteLink>
                    </div>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      </Panel>
      <Panel>
        <SectionHeading
          eyebrow="Đợt đi gần"
          title="Một số đợt khởi hành đang mở bán"
          description="Khách có thể nhìn nhanh các đợt gần nhất theo thị trường trước khi đi sâu vào từng line tour."
        />
        <DepartureStrip departures={departures} locale={locale} />
      </Panel>
    </div>
  )
}

export const TourCampaignPage = ({
  campaign,
  departures,
  locale,
}: {
  campaign: Record<string, any>
  departures: Array<Record<string, any>>
  locale: 'en' | 'vi'
}) => (
  <div className="container space-y-8">
    <Panel className="overflow-hidden p-0">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="p-6">
          <p className="site-brand-kicker text-xs font-semibold uppercase tracking-[0.18em]">
            Campaign theo mùa
          </p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight md:text-4xl">
            {campaign.title}
          </h1>
          <p className="mt-3 text-sm leading-7 text-muted-foreground md:text-base">
            {campaign.summary}
          </p>
        </div>
        <div className="relative min-h-72 bg-muted">
          <Media
            fill
            imgClassName="object-cover"
            priority
            pictureClassName="absolute inset-0"
            resource={campaign.heroMedia || null}
            size="(max-width: 1023px) 100vw, (max-width: 1375px) 45vw, 38rem"
          />
        </div>
      </div>
    </Panel>
    <Panel>
      <SectionHeading
        eyebrow="Đợt nổi bật"
        title="Các đợt nổi bật trong campaign"
        description="Campaign dùng chung dữ liệu tour và departure để giữ một nguồn thật cho giá, route và lịch khởi hành."
      />
      <DepartureStrip departures={departures} locale={locale} />
    </Panel>
  </div>
)

export const TourSchedulePage = ({
  hotlines,
  locale,
  schedule,
  snapshot,
}: {
  hotlines?: HotlineItem[]
  locale: 'en' | 'vi'
  schedule?: SchedulePageViewModel | null
  snapshot?: WingsGoScheduleSnapshot | null
}) => {
  const isEn = locale === 'en'
  const resolvedHotlines =
    hotlines !== undefined ? hotlines : resolveSiteHotlines(undefined, 'wings-go')
  const zaloCTA = getSharedZaloCTA('wings-go', locale)
  const trustSignals = isEn
    ? [
        '📅 Itinerary and tour prices',
        '🌏 Tours and visa support',
        '🎧 Thoughtful support throughout',
      ]
    : ['📅 Lịch trình & giá tour', '🌏 Tour & Visa', '🎧 Hỗ trợ tận tâm']

  if (snapshot) {
    return (
      <div className="wingsgo-schedule container py-6 space-y-8">
        <WingsGoScheduleBrowser locale={locale} snapshot={snapshot} />

        {/* Khối Trước khi giữ chỗ (Assurance, D14) */}
        <WingsGoScheduleAssurance
          hotlines={resolvedHotlines}
          locale={locale}
          zaloCTA={zaloCTA}
        />
      </div>
    )
  }

  if (!schedule) {
    return null
  }

  const markets = [
    {
      key: 'korea',
      title: isEn ? '🔥 BEST-SELLING SOUTH KOREA TOURS' : '🔥 TOUR HÀN QUỐC BÁN CHẠY',
      slug: 'han-quoc',
    },
    {
      key: 'japan',
      title: isEn ? '🔥 BEST-SELLING JAPAN TOURS' : '🔥 TOUR NHẬT BẢN BÁN CHẠY',
      slug: 'nhat-ban',
    },
    {
      key: 'china',
      title: isEn ? '🔥 BEST-SELLING CHINA TOURS' : '🔥 TOUR TRUNG QUỐC BÁN CHẠY',
      slug: 'trung-quoc',
    },
  ]
  const marketHighlights = markets.map((market) => ({
    ...market,
    departure: getPriorityMarketDeparture(schedule.departures, market.key),
  }))

  return (
    <div className="container space-y-8">
      <Panel>
        <SectionHeading
          eyebrow={isEn ? 'WingsGo departure schedule' : 'Lịch khởi hành outbound'}
          level="h1"
          title={isEn ? '2026 departures & tour prices' : 'Lịch khởi hành & giá Tour 2026'}
          description={
            isEn
              ? 'Choose a destination, scan flight dates and clear tour prices, then explore the full itinerary.'
              : 'Chọn điểm đến yêu thích, xem nhanh lịch bay và mức giá siêu hấp dẫn → khám phá lịch trình chi tiết.'
          }
        />
        <div className="grid gap-4 lg:grid-cols-[1.2fr_repeat(3,minmax(0,1fr))]">
          <div className="rounded-[24px] border border-border/60 bg-background p-5">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              {isEn ? 'Currently listed' : 'Toàn cảnh mở bán'}
            </p>
            <p className="mt-2 text-3xl font-semibold text-foreground">
              {isEn
                ? `${schedule.heroStats.openCount} departures`
                : `${schedule.heroStats.openCount} đợt`}{' '}
              • {isEn ? 'from' : 'giá từ'}{' '}
              {formatTourPrice(schedule.heroStats.lowestPrice) || (isEn ? 'Contact us' : 'Liên hệ')}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {isEn
                ? 'South Korea, Japan and China with dates, airline information and a clear next step.'
                : 'Hàn Quốc, Nhật Bản, Trung Quốc với lịch đi rõ và bước tư vấn nhanh.'}
            </p>
          </div>
          <div className="rounded-[24px] bg-muted/35 p-5">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              {isEn ? 'Next departure' : 'Đợt gần nhất'}
            </p>
            <p className="mt-2 text-2xl font-semibold text-foreground">
              {formatTourDate(schedule.heroStats.nextDeparture?.departureDate, locale) ||
                (isEn ? 'Updating' : 'Đang cập nhật')}
            </p>
          </div>
          <div className="rounded-[24px] bg-muted/35 p-5">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              {isEn ? 'Lowest listed price' : 'Giá thấp nhất'}
            </p>
            <p className="mt-2 text-2xl font-semibold text-foreground">
              {formatTourPrice(schedule.heroStats.lowestPrice) || (isEn ? 'Contact us' : 'Liên hệ')}
            </p>
          </div>
          <div className="rounded-[24px] bg-muted/35 p-5">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              {isEn ? 'Quick advice' : 'Tư vấn nhanh'}
            </p>
            <SiteLink
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[var(--site-brand)] px-4 text-center text-sm font-semibold text-white no-underline"
              href={getContactPath('wings-go')}
              data-wingsgo-contact="schedule-quick-advice"
            >
              {isEn ? 'Get tour advice' : 'Nhận tư vấn chọn đợt đi'}
            </SiteLink>
          </div>
        </div>
      </Panel>

      <Panel>
        <SectionHeading
          eyebrow={isEn ? 'Featured by destination' : 'Tour nổi bật theo thị trường'}
          title={isEn ? 'Browse tours by destination' : 'Chọn hành trình theo điểm đến'}
          description={
            isEn
              ? 'Compare the next listed route and its current departure price in each market.'
              : 'Xem nhanh tuyến, hãng bay và giá từ của đợt gần nhất theo từng thị trường.'
          }
        />
        <div className="grid gap-4 md:grid-cols-3">
          {marketHighlights.map(({ departure, key, slug, title }) => {
            const product = departure
              ? asDoc<Record<string, any>>(departure.tourProduct)
              : null
            const href = product?.slug ? getTourPath(product.slug) : `/thi-truong/${slug}`

            return (
              <article className="flex h-full flex-col rounded-[24px] border border-border/70 bg-card p-5" key={key}>
                <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--site-brand)]">{title}</h2>
                {departure ? (
                  <dl className="mt-4 grid flex-1 gap-3 text-sm">
                    <div>
                      <dt className="text-muted-foreground">{isEn ? 'Route' : 'Tuyến'}</dt>
                      <dd className="font-semibold">{product?.title || (isEn ? 'Tour details' : 'Chi tiết tour')}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{isEn ? 'Airline' : 'Hãng bay'}</dt>
                      <dd className="font-semibold">{departure.airline || (isEn ? 'Updating' : 'Đang cập nhật')}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{isEn ? 'From' : 'Giá từ'}</dt>
                      <dd className="text-lg font-bold text-foreground">
                        {formatTourPrice(departure.priceFrom, departure.currency) || (isEn ? 'Contact us' : 'Liên hệ')}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-4 flex-1 text-sm text-muted-foreground">
                    {isEn ? 'No upcoming departure is listed yet.' : 'Chưa có lịch khởi hành sắp tới.'}
                  </p>
                )}
                <SiteLink
                  className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full border border-border px-4 text-sm font-semibold no-underline"
                  href={href}
                >
                  {isEn ? 'View itinerary ➔' : 'Xem hành trình ➔'}
                </SiteLink>
              </article>
            )
          })}
        </div>
      </Panel>

      <Panel>
        <SectionHeading
          eyebrow={isEn ? 'Upcoming departures' : 'Đợt đi gần'}
          title={isEn ? 'Open tours and departures' : 'Một số đợt khởi hành đang mở bán'}
          description={
            isEn
              ? 'Compare upcoming dates by destination, airline and confirmed availability.'
              : 'Xem các đợt gần nhất theo thị trường, hãng bay và tình trạng chỗ đã xác minh.'
          }
        />
        <DepartureStrip departures={schedule.featuredDepartures} locale={locale} />
      </Panel>

      <Panel>
        <SectionHeading
          eyebrow={isEn ? 'Filter and compare' : 'Lọc và so sánh'}
          title={isEn ? 'All upcoming departures' : 'Tất cả đợt khởi hành đang mở bán'}
          description={
            isEn
              ? 'Filter by destination, month, airline or availability, then compare each departure.'
              : 'Lọc theo thị trường, tháng, hãng bay và tình trạng chỗ rồi so sánh từng đợt.'
          }
        />
        <ScheduleInteractiveDepartures departures={schedule.departures} locale={locale} />
      </Panel>

      <Panel>
        <div className="rounded-[24px] border border-border/60 bg-muted/20 p-5 md:p-8">
          <h2 className="text-2xl font-semibold text-foreground md:text-3xl">
            {isEn ? 'Ready for a memorable journey?' : 'Sẵn sàng cho hành trình đáng nhớ?'}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {trustSignals.map((item) => (
              <li className="rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold" key={item}>
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">
            {isEn
              ? 'Do not miss a departure that fits. Send a request and the WingsGo team will recommend a program, check availability and provide a quote.'
              : 'Đừng bỏ lỡ lịch khởi hành phù hợp. Gửi yêu cầu để đội ngũ WingsGo tư vấn chương trình, kiểm tra chỗ và báo giá.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <SiteLink
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--site-brand)] px-5 text-sm font-semibold text-white no-underline"
              href={getContactPath('wings-go')}
              data-wingsgo-contact="schedule-assurance"
            >
              {isEn ? 'GET ADVICE & A QUOTE' : 'NHẬN TƯ VẤN & BÁO GIÁ'}
            </SiteLink>
            {resolvedHotlines.map((item, idx) => (
              <a
                key={item.normalized}
                className="inline-flex min-h-11 items-center font-semibold text-foreground no-underline"
                href={item.href}
              >
                {item.label
                  ? `${item.label}: ${formatHotlineDisplay(item.normalized)}`
                  : `${idx === 0 ? (isEn ? 'Call' : 'Hotline') : (isEn ? 'Alt' : 'Hotline 2')}: ${formatHotlineDisplay(item.normalized)}`}
              </a>
            ))}
            {zaloCTA ? (
              <a
                className="inline-flex min-h-11 items-center font-semibold text-foreground underline"
                href={zaloCTA.href}
                rel="noopener noreferrer"
                target="_blank"
              >
                Zalo
              </a>
            ) : null}
          </div>
        </div>
      </Panel>
    </div>
  )
}
