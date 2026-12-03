import type { CuratedTourCardData } from '@/components/WingsGoTourCuration/types'
import { buildWingsGoCatalogCard, resolveWingsGoFeaturedCards, type WingsGoCatalogCard } from './wingsGoCatalog'

type CardInput = Parameters<typeof buildWingsGoCatalogCard>[0]
export type CurationPreviewProduct = CardInput['product'] & {
  wrapperPage?: CardInput['product']['wrapperPage'] & Partial<NonNullable<CardInput['wrapper']>>
}
export type CurationPreviewDeparture = CardInput['departures'][number]
export type CurationPreviewWrapper = NonNullable<CardInput['wrapper']>

const relationID = (value: unknown) => {
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (value && typeof value === 'object' && 'id' in value) return String(value.id)
  return null
}

/** Keep invalid selections in their slots; only eligible cards reach public components. */
export const mapWingsGoCurationPreview = ({
  departures,
  ids,
  locale,
  now,
  products,
  siteID,
}: {
  departures: CurationPreviewDeparture[]
  ids: Array<number | string>
  locale: 'en' | 'vi'
  now: Date
  products: CurationPreviewProduct[]
  siteID: number | string
}): CuratedTourCardData[] => ids.map((id, index) => {
  const product = products.find(
    (candidate) => String(candidate.id) === String(id) && relationID(candidate.site) === String(siteID),
  )
  const wrapper = product?.wrapperPage
  const populatedWrapper = wrapper && typeof wrapper === 'object' && wrapper.id != null
    ? { ...wrapper, id: wrapper.id }
    : null
  const futureDepartures = departures.filter((departure) =>
    relationID(departure.site) === String(siteID) &&
    relationID(departure.tourProduct) === String(id) &&
    departure._status === 'published' &&
    new Date(departure.departureDate || '').getTime() > now.getTime(),
  )
  const previewCard = product ? buildWingsGoCatalogCard({
    departures: futureDepartures,
    locale,
    now,
    product,
    wrapper: populatedWrapper,
  }) : null
  const isEn = locale === 'en'
  const warnings: string[] = []
  if (futureDepartures.length === 0) {
    warnings.push(isEn ? 'Missing future departure' : 'Thiếu lịch khởi hành tương lai')
  }
  if (!previewCard) {
    warnings.push(isEn ? 'Not eligible for the public catalog' : 'Chưa đủ điều kiện hiển thị công khai')
  }
  if (!previewCard || previewCard.price.kind === 'contact') {
    warnings.push(isEn ? 'Missing verified price — contact us' : 'Thiếu giá đã xác minh — liên hệ')
  }
  return {
    id,
    slotNumber: index + 1,
    title: product?.title || `Tour #${id}`,
    slug: product?.slug || '',
    market: product?.market,
    durationDays: product?.durationDays,
    durationNights: product?.durationNights,
    thumbnailUrl: previewCard?.image?.url,
    priceFrom: previewCard?.price.kind === 'verified' ? previewCard.price.value : null,
    currency: previewCard?.price.kind === 'verified' ? previewCard.price.currency : null,
    nextDepartureDate: previewCard?.nextDeparture.date,
    departureCity: previewCard?.nextDeparture.departureCity,
    airline: previewCard?.nextDeparture.airline,
    promoLabel: previewCard?.nextDeparture.promoLabel,
    isPublished: product?._status === 'published',
    hasFutureDeparture: futureDepartures.length > 0,
    hasWrapperPage: Boolean(populatedWrapper),
    wrapperPagePathname: populatedWrapper?.pathname,
    previewCard,
    warnings,
  }
})

/** Preview this form's unsaved curation, then the public algorithmic fallback. */
export const resolveWingsGoCurationPreview = (
  input: Parameters<typeof mapWingsGoCurationPreview>[0],
): CuratedTourCardData[] => {
  const inventory = mapWingsGoCurationPreview({
    ...input,
    ids: input.products.map((product) => product.id),
  })
  const cards = inventory.map((tour) => tour.previewCard)
    .filter((card): card is WingsGoCatalogCard => Boolean(card))
  return resolveWingsGoFeaturedCards(cards, input.ids).map((card, index) => ({
    ...inventory.find((tour) => String(tour.id) === String(card.id))!,
    slotNumber: index + 1,
  }))
}
