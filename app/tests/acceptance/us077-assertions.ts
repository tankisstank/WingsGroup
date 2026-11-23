import { expect, type Locator, type Page } from '@playwright/test'
import type { Payload } from 'payload'
import type { WingsGoCatalogCard } from '../../src/tours/wingsGoCatalog'

export async function readCuratedCards(payload: Payload, siteID: number) {
  const { getWingsGoFeaturedTours } = await import('../../src/tours/wingsGoCatalog')
  return getWingsGoFeaturedTours({ payload, site: { id: siteID, code: 'wings-go' }, locale: 'vi', limit: 4 })
}

export async function assertHomepageDepartures(page: Page, payload: Payload, siteID: number) {
  const { defaultHomepageDeparturePolicy, parseHomepageDeparturePolicy, selectHomepageDepartures,
    countHomepageWorkingDays } = await import('../../src/tours/homepageDeparturePolicy')
  const { normalizeDepartureCard } = await import('../../src/tours/queries')
  const { formatTourDate, formatTourPrice } = await import('../../src/tours/utils')
  const { toBusinessCalendarDay } = await import('../../src/tours/businessCalendar')
  const settings = await payload.find({ collection: 'site-settings', depth: 0, locale: 'vi',
    limit: 2, where: { site: { equals: siteID } } })
  expect(settings.docs).toHaveLength(1)
  const configured = settings.docs[0].homepageDeparturePolicy
  const policy = configured == null ? defaultHomepageDeparturePolicy : parseHomepageDeparturePolicy(configured)
  expect(policy, 'Published homepage policy must parse').not.toBeNull()
  if (!policy) throw new Error('Invalid published homepage departure policy')
  const now = new Date()
  const departures = await payload.find({ collection: 'tour-departures', depth: 2, draft: false,
    fallbackLocale: false, locale: 'vi', limit: 0, pagination: false, sort: 'departureDate,id',
    where: { and: [{ site: { equals: siteID } }, { _status: { equals: 'published' } },
      { 'tourProduct.site': { equals: siteID } }, { 'tourProduct._status': { equals: 'published' } }] } })
  const expected = selectHomepageDepartures({ policy, now,
    departures: departures.docs.map((departure) => normalizeDepartureCard(departure, false, now, 'vi')) })
  const section = page.locator('section[aria-labelledby="wingsgo-nearest-departures-title"]')
  await expect(section.getByRole('heading', { name: 'Lịch khởi hành sắp tới', exact: true })).toBeVisible()
  await expect(section.locator('article')).toHaveCount(policy.routes.length)
  expect(expected.map(({ route }) => route.key)).toEqual(policy.routes.map((route) => route.key))
  await expect(section).not.toContainText('Chưa publish')
  await expect(section).not.toContainText('Tour đang mở bán')
  for (const [index, result] of expected.entries()) {
    const card = section.locator('article').nth(index)
    await expect(card.locator('p').first()).toHaveText(result.route.labelVi)
    const cta = card.locator('a[href*="departureId="]')
    if (!result.departure) {
      await expect(cta).toHaveCount(0)
      await expect(card.locator('h3')).toHaveCount(0)
      await expect(card).toContainText(result.reason === 'calendar-unconfirmed'
        ? 'đang được cập nhật lịch nghỉ lễ chính thức'
        : 'chưa có đợt khởi hành phù hợp với thời gian chuẩn bị tối thiểu')
      await expect(card.getByRole('link', { name: 'Xem toàn bộ lịch', exact: true })).toHaveAttribute('href', '/lich-khoi-hanh')
      continue
    }
    await expect(cta).toHaveCount(1)
    const url = new URL(await cta.getAttribute('href') || '', 'http://wingsgo.local:3196')
    expect(url.searchParams.get('departureId')).toBe(String(result.departure.id))
    const source = departures.docs.find((departure) => String(departure.id) === String(result.departure!.id))!
    const product = source.tourProduct
    expect(product && typeof product === 'object').toBeTruthy()
    if (!product || typeof product !== 'object') throw new Error('Missing published departure product')
    expect(source._status).toBe('published')
    expect(product._status).toBe('published')
    expect(String(typeof source.site === 'object' ? source.site?.id : source.site)).toBe(String(siteID))
    expect(String(typeof product.site === 'object' ? product.site?.id : product.site)).toBe(String(siteID))
    const explicitlyAssigned = policy.routes.find((route) => route.tourProductIDs.some((id) => String(id) === String(product.id)))
    expect(explicitlyAssigned?.key || (result.route.markets.includes(product.market) ? result.route.key : null)).toBe(result.route.key)
    expect(countHomepageWorkingDays(now, source.departureDate, policy.calendars)).toBeGreaterThanOrEqual(result.route.minimumWorkingDays)
    expect(url.searchParams.get('departureDate')).toBe(toBusinessCalendarDay(source.departureDate))
    await expect(card.locator('h3')).toHaveText(result.departure.tourProduct && typeof result.departure.tourProduct === 'object'
      ? result.departure.tourProduct.title || '' : '')
    await expect(card).toContainText(formatTourDate(source.departureDate, 'vi')!)
    await expect(card).toContainText(source.airline!)
    if (source.flightNumber) await expect(card).toContainText(source.flightNumber)
    await expect(card).toContainText(formatTourPrice(result.departure.priceFrom, result.departure.currency)!)
    await expect(card.getByRole('link', { name: 'Xem tour', exact: true })).toHaveAttribute('href', `/tour/${product.slug}`)
  }
}

export async function assertTourCardContent(cards: Locator, expected: WingsGoCatalogCard[]) {
  for (const [index, card] of (await cards.all()).entries()) {
    const source = expected[index]
    await card.scrollIntoViewIfNeeded()
    await expect.soft(card.locator('img')).toBeVisible()
    const imageWidth = await card.locator('img').evaluate(async (image) => {
      const element = image as HTMLImageElement
      try {
        await element.decode()
      } catch {
        return element.naturalWidth
      }
      return element.naturalWidth
    })
    expect.soft(imageWidth, `Tour card ${index + 1} image must load`).toBeGreaterThan(0)
    await expect.soft(card).toContainText(source.title)
    await expect.soft(card).toContainText(source.summary)
    if (source.nextDeparture.promoLabel) await expect.soft(card).toContainText(source.nextDeparture.promoLabel)
    await expect.soft(card).toContainText(/\d[\d.]+\s?₫|Liên hệ/)
  }
}

export async function assertProductionResponse(page: Page) {
  const html = await page.content()
  expect(html, 'Acceptance requires parent production standalone, not development HMR').not.toContain('/_next/webpack-hmr')
  expect(html, 'Acceptance requires production asset names').not.toContain('/_next/static/chunks/main-app.js')
}

export async function assertContactIntro(page: Page) {
  await expect(page.locator('[data-wingsgo-contact-hero="true"]')).toBeVisible()
  await expect(page.locator('.wingsgo-contact-benefits li')).toHaveCount(4)
}

export async function assertPdfDownload(page: Page) {
  const pdfLink = page.locator('a[download][href*=".pdf"]')
  await expect(pdfLink).toBeVisible()
  const downloadEvent = page.waitForEvent('download')
  await pdfLink.click()
  const download = await downloadEvent
  const failure = await download.failure()
  expect.soft(failure, 'Fixture PDF must actually download from standalone media').toBeNull()
  if (failure) return
  const stream = await download.createReadStream()
  const chunks: Buffer[] = []
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk))
  const bytes = Buffer.concat(chunks)
  expect(bytes.subarray(0, 8).toString()).toMatch(/^%PDF-1\./)
  expect(bytes.toString()).toContain('US077 Test itinerary')
}


export async function noOverflow(page: Page) {
  expect.soft(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'No document horizontal overflow').toBe(true)
}
export async function fillContact(page: Page, fixture: { prefix: string; tours: Array<{ slug: string }> }) {
  const form = page.locator('form').filter({ has: page.locator('button.site-form-submit') }).first()
  await expect(form).toBeVisible()
  for (const [name, value] of Object.entries({
    'full-name': fixture.prefix,
    phone: '0000000777',
    destination: 'US077 synthetic Korea',
    guests: '4',
    'tour-interest': fixture.tours[0].slug,
    message: `${fixture.prefix} synthetic acceptance only`,
  })) {
    const input = form.locator(`[name="${name}"]`)
    if (await input.count()) await input.fill(value)
  }
  return form
}

export async function assertDepartureData(page: Page, fixture: {
  tours: Array<{ id: number }>
  departures: Array<{ id: number; tourID: number; status: string }>
}, width: number) {
  const departures = fixture.departures.filter((departure) => departure.tourID === fixture.tours[0].id)
  const rowFor = (departure: { id: number }) => page.locator(width >= 768
    ? `[data-departure-id="${departure.id}"]`
    : `[data-od-id="departure-${departure.id}"]`)
  const open = rowFor(departures.find((departure) => departure.status === 'open')!)
  const limited = rowFor(departures.find((departure) => departure.status === 'limited')!)
  const soldOut = rowFor(departures.find((departure) => departure.status === 'sold-out')!)
  await expect(open).toContainText('12.000.777')
  await expect(limited).toContainText('Sắp hết chỗ')
  await expect(soldOut).toContainText('Đã kín')
  if (width >= 768) {
    await expect(open.locator('del')).toContainText('15.000.777')
    await expect(open).toContainText('Tích lũy 777')
    await expect(limited.locator('del')).toHaveCount(0)
    await expect(limited).not.toContainText('Tích lũy')
    await expect(soldOut.locator('[data-od-id="tour-departure-cta"]')).toHaveText('Gửi yêu cầu')
  }
  const stale = rowFor(departures.find((departure) => departure.status === 'stale')!)
  if (await stale.count()) await expect(stale).not.toContainText('777')
}
