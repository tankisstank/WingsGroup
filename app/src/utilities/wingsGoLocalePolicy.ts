// Audited US086 publication scope; expand only after an explicit content review.
const vietnameseFallbacks: Readonly<Record<string, string>> = {
  '/': '/',
  '/campaign': '/campaign',
  '/campaign/he-2026-han-quoc': '/campaign/he-2026-han-quoc',
  '/campaign/he-2026-nhat-ban': '/campaign/he-2026-nhat-ban',
  '/campaign/trung-quoc-gia-ro': '/campaign/trung-quoc-gia-ro',
  '/gioi-thieu': '/gioi-thieu',
  '/lich-khoi-hanh': '/lich-khoi-hanh',
  '/lien-he': '/lien-he',
  '/posts': '/posts',
  '/posts/cach-doc-lich-khoi-hanh-va-gia': '/posts/cach-doc-lich-khoi-hanh-va-gia',
  '/posts/campaign-mua-he-dan-khach-di-dau': '/posts/campaign-mua-he-dan-khach-di-dau',
  '/thi-truong': '/thi-truong',
  '/thi-truong/han-quoc': '/thi-truong/han-quoc',
  '/thi-truong/nhat-ban': '/thi-truong/nhat-ban',
  '/thi-truong/trung-quoc': '/thi-truong/trung-quoc',
  '/tour': '/tour',
  '/ve-wingsgo': '/ve-wingsgo',
  '/about': '/gioi-thieu',
  '/contact': '/lien-he',
  '/departures': '/lich-khoi-hanh',
  '/markets': '/thi-truong',
  '/markets/china': '/thi-truong/trung-quoc',
  '/markets/japan': '/thi-truong/nhat-ban',
  '/markets/korea': '/thi-truong/han-quoc',
  '/campaign/china-clear-pricing': '/campaign/trung-quoc-gia-ro',
  '/campaign/summer-2026-japan': '/campaign/he-2026-nhat-ban',
  '/campaign/summer-2026-korea': '/campaign/he-2026-han-quoc',
}

// Input is locale/tenant-prefix free. Callers must gate on WingsGo and EN.
export const getWingsGoVietnameseFallbackPath = (pathname: string): string | null =>
  Object.hasOwn(vietnameseFallbacks, pathname) ? vietnameseFallbacks[pathname]! : null
