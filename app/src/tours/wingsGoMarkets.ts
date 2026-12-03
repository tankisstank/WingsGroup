export const WINGSGO_MARKET_LABELS: Record<string, { en: string; vi: string }> = {
  cambodia: { en: 'Cambodia', vi: 'Campuchia' },
  china: { en: 'China', vi: 'Trung Quốc' },
  indochina: { en: 'Indochina', vi: 'Đông Dương' },
  japan: { en: 'Japan', vi: 'Nhật Bản' },
  korea: { en: 'South Korea', vi: 'Hàn Quốc' },
  laos: { en: 'Laos', vi: 'Lào' },
  myanmar: { en: 'Myanmar', vi: 'Myanmar' },
  other: { en: 'Other destinations', vi: 'Tuyến khác' },
  thailand: { en: 'Thailand', vi: 'Thái Lan' },
  vietnam: { en: 'Vietnam', vi: 'Việt Nam' },
}

export function isOutboundMarket(value: unknown): value is string {
  return typeof value === 'string' && value !== 'vietnam' && Object.hasOwn(WINGSGO_MARKET_LABELS, value)
}

export function outboundMarketOptions(markets: ReadonlyArray<{ market: string; count: number }>) {
  return markets.filter(item => isOutboundMarket(item.market) && item.count > 0).map(item => ({
    value: item.market,
    label: WINGSGO_MARKET_LABELS[item.market].vi,
    count: item.count,
  }))
}
