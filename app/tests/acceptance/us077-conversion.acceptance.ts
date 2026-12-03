import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { assertContactIntro, assertDepartureData, assertHomepageDepartures, assertPdfDownload, assertProductionResponse, assertTourCardContent, fillContact, noOverflow, readCuratedCards } from './us077-assertions'
import { assertDatabase, loadFixture } from '../../scripts/us077-acceptance-fixtures'

let fixture: any
let payload: any

test.beforeAll(async () => {
  assertDatabase()
  fixture = await loadFixture()
  const [{ getPayload }, { default: config }] = await Promise.all([
    import('payload'),
    import('../../src/payload.config'),
  ])
  payload = await getPayload({ config })
})
test.afterAll(async () => {
  await payload?.destroy()
})
test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => {
    const host = new URL(route.request().url()).hostname
    if (['wingsgo.vn', 'wingsgo.local', 'localhost', '127.0.0.1'].includes(host)) return route.continue()
    return route.abort('blockedbyclient')
  })
})
async function navigate(page: Page, path: string) {
  await page.goto(path, { waitUntil: 'domcontentloaded' })
  await assertProductionResponse(page)
  await expect(page.locator('.site-language-switcher').first()).toHaveAttribute('data-client-ready', 'true')
  await expect(page.locator('main')).toBeVisible()
  await expect(page.locator('body')).not.toContainText('Application error:')
}

for (const width of [1440, 1024, 768, 390]) {
  test(`TASK02/03 chrome and keyboard widget ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await navigate(page, '/')
    const expectedPhone = `tel:${fixture.settings.supportPhone.replace(/\D/g, '')}`
    const header = page.locator('header.site-header')
    await expect(header).toBeVisible()
    const headerPhones = await header.locator('a[href^="tel:"]').evaluateAll((links) => links.map((link) => link.getAttribute('href')))
    expect.soft(headerPhones).toContain(expectedPhone)
    expect.soft(headerPhones).not.toContain('tel:0912910101')
    if (width === 1440) {
      const bar = await page.locator('.site-header__bar').boundingBox()
      expect.soft(bar?.height, 'Desktop header remains one row').toBeLessThan(100)
      await expect(page.locator('nav[aria-label="Primary navigation"]')).toBeVisible()
    }
    const trigger = page.locator('button[aria-controls="site-contact-dialog"]')
    await trigger.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Đóng', exact: true })).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(dialog.locator('a').last()).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: 'Đóng', exact: true })).toBeFocused()
    await expect(dialog.locator(`a[href="${expectedPhone}"]`)).toBeVisible()
    const emails = dialog.locator('a[href^="mailto:"]')
    await expect(emails).toHaveCount(2)
    await expect(dialog.locator('a[href="/lien-he"]')).toBeVisible()
    const bounds = await dialog.boundingBox()
    expect.soft(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width).toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
    const footer = page.locator('footer.site-footer')
    await footer.scrollIntoViewIfNeeded()
    await expect(footer.locator(`a[href="${expectedPhone}"]`).first()).toBeVisible()
    await expect(footer).toContainText(fixture.settings.registeredOfficeAddress)
    // The October contact consolidation keeps WingsGo footer contacts compact.
    await expect(footer.locator('a[href*="zalo.me"]')).toHaveCount(0)
    await noOverflow(page)
  })

  test(`TASK06/07 homepage real markets curation grid ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await navigate(page, '/')
    await assertHomepageDepartures(page, payload, fixture.siteID)
    const expectedCards = await readCuratedCards(payload, fixture.siteID)
    const heroCards = page.locator('.site-hero__commerce-panel .site-departure-row')
    expect.soft(await heroCards.count()).toBe(3)
    for (const [index, card] of (await heroCards.all()).entries()) {
      await expect.soft(card.locator('img')).toHaveCount(1)
      await expect.soft(card).toContainText(expectedCards[index].title)
      if (expectedCards[index].nextDeparture.promoLabel) await expect.soft(card).toContainText(expectedCards[index].nextDeparture.promoLabel!)
    }
    const hot = page.locator('section[aria-labelledby="wingsgo-hot-tours-title"]')
    await expect(hot).toBeVisible()
    const cards = hot.locator('article')
    await expect(cards).toHaveCount(4)
    await assertTourCardContent(cards, expectedCards)
    for (const tour of expectedCards) {
      await expect.soft(hot.locator(`a[href$="/tour/${tour.slug}"]`).first()).toBeVisible()
    }
    const grid = cards.first().locator('..')
    if (width === 1440) expect.soft((await grid.evaluate((element) => getComputedStyle(element).gridTemplateColumns)).split(' ').length).toBe(4)
    const destinations = page.locator('section[aria-labelledby="wingsgo-destinations-title"]')
    for (const slug of ['han-quoc', 'nhat-ban', 'trung-quoc']) {
      await expect(destinations.locator(`a[href$="/thi-truong/${slug}"]`)).toBeVisible()
    }
    await noOverflow(page)
  })

  for (const locale of ['vi', 'en']) {
    test(`TASK14 schedule three markets ${locale} ${width}`, async ({ page, request }) => {
      await page.setViewportSize({ width, height: 1000 })
      if (locale === 'en') {
        const response = await request.get('http://127.0.0.1:3196/en/lich-khoi-hanh', {
          headers: { Host: 'wingsgo.vn:3196' }, maxRedirects: 0,
        })
        expect(response.status(), 'Approved EN schedule falls back with temporary redirect').toBe(307)
        const location = response.headers().location
        expect(location).toBeTruthy()
        expect(new URL(location!, 'http://wingsgo.vn:3196').pathname).toBe('/lich-khoi-hanh')
      }
      await navigate(page, locale === 'en'
        ? 'http://wingsgo.vn:3196/en/lich-khoi-hanh'
        : '/lich-khoi-hanh')
      await expect(page).toHaveURL((url) => url.pathname === '/lich-khoi-hanh')
      const hero = page.locator('[data-od-id="schedule-hero"]')
      await expect(hero.locator('h1')).toBeVisible()
      await expect(hero).toContainText('khởi hành')
      const cards = page.locator('.wingsgo-schedule-market-card')
      await expect(cards).toHaveCount(3)
      for (const market of ['korea', 'japan', 'china']) {
        const card = page.locator(`.wingsgo-schedule-market-card[data-market="${market}"]`)
        await card.scrollIntoViewIfNeeded()
        await expect(card).toBeVisible()
        await card.focus()
        await page.keyboard.press('Enter')
        await expect(card).toHaveAttribute('aria-pressed', 'true')
        await page.keyboard.press('Enter')
      }
      const assurance = page.locator('[data-od-id="schedule-assurance"]')
      await assurance.scrollIntoViewIfNeeded()
      await expect(assurance).toBeVisible()
      await expect(assurance.locator('a[href*="lien-he"]')).toBeVisible()
      await expect(assurance.locator('a[href^="tel:"]')).toBeVisible()
      await expect(assurance.locator('a[href*="zalo.me"]')).toBeVisible()
      await noOverflow(page)
    })
  }

  test(`TASK13 itinerary month/year selected departure PDF ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    const tour = fixture.tours[0]
    await navigate(page, `/tour/${tour.slug}`)
    await expect(page.locator('h1')).toContainText(tour.title)
    const day = page.locator('details.tour-itinerary-day').first()
    await expect(day).toBeVisible()
    const open = await day.evaluate((element) => (element as HTMLDetailsElement).open)
    await day.locator('summary').click()
    expect(await day.evaluate((element) => (element as HTMLDetailsElement).open)).toBe(!open)
    await day.locator('summary').click()
    expect(await day.evaluate((element) => (element as HTMLDetailsElement).open)).toBe(open)
    await assertDepartureData(page, fixture, width)
    await page.getByRole('tab', { name: 'Tháng 3 2028', exact: true }).click()
    await expect(page.getByRole('tab', { name: 'Tháng 3 2028', exact: true })).toHaveAttribute('aria-selected', 'true')
    if (width >= 768) await expect(page.locator('#tour-departure-panel tbody tr')).toHaveCount(1)
    const target = fixture.departures.find((departure: any) => departure.tourID === tour.id && departure.status === 'limited')
    await page.getByRole('tab', { name: 'Tháng 4 2027', exact: true }).click()
    if (width >= 768) {
      const row = page.locator(`[data-departure-id="${target.id}"]`)
      await row.click()
      const cta = row.locator('[data-od-id="tour-departure-cta"]')
      await expect(cta).toHaveAttribute('href', new RegExp(`departureId=${target.id}`))
      await cta.click()
    } else {
      await page.locator(`[data-od-id="select-${target.id}"]`).click()
      await expect(page.locator(`[data-od-id="select-${target.id}"]`)).toHaveAttribute('aria-pressed', 'true')
      const cta = page.locator(`a[href*="departureId=${target.id}"]:visible`).first()
      await expect(cta).toBeVisible()
      await cta.click()
    }
    await expect(page).toHaveURL(/lien-he/)
    await expect(page.locator('[name="departure-date"]')).toHaveValue(target.date)
    await noOverflow(page)
    await navigate(page, `/tour/${tour.slug}`)
    await assertPdfDownload(page)
    await noOverflow(page)
  })
}

test('TASK13 missing PDF is explained and disabled', async ({ page }) => {
  await navigate(page, `/tour/${fixture.tours[1].slug}`)
  await expect(page.locator('a[download]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Tải lịch trình tour/ })).toBeDisabled()
})

test('TASK04 validated contact submits real local lead and selected context', async ({ page }) => {
  const leadName = `${fixture.prefix}-${randomUUID()}`
  const startedAt = Date.now()
  const tour = fixture.tours[0]
  const departure = fixture.departures.find((entry: any) => entry.tourID === tour.id && entry.status === 'open')
  await navigate(page, `https://wingsgo.vn/lien-he?tour=${tour.slug}&tourId=${tour.id}&departureId=${departure.id}&departureDate=${departure.date}&intent=hold-seat&source=us077-acceptance&guests=4`)
  await assertContactIntro(page)
  const form = await fillContact(page, { ...fixture, prefix: leadName })
  for (const name of ['full-name', 'phone', 'destination', 'departure-date', 'guests', 'tour-interest']) {
    await expect.soft(form.locator(`[name="${name}"]`)).toBeVisible()
  }
  const phone = form.locator('[name="phone"]')
  await phone.fill('abc')
  expect(await phone.evaluate((element) => !(element as HTMLInputElement).checkValidity())).toBe(true)
  await phone.fill('0000000777')
  await form.locator('[name="full-name"]').fill('')
  expect(await form.locator('[name="full-name"]').evaluate((element) => (element as HTMLInputElement).validity.valueMissing)).toBe(true)
  await form.locator('button.site-form-submit').click()
  await expect.soft(form).toContainText(/bắt buộc|Vui lòng|Họ/i)
  await form.locator('[name="full-name"]').fill(leadName)
  await expect(form.locator('[name="departure-date"]')).toHaveValue(departure.date)
  await expect(form.locator('[name="guests"]')).toHaveValue('4')
  await form.locator('[name="guests"]').fill('0')
  expect(await form.locator('[name="guests"]').evaluate((element) => (element as HTMLInputElement).validity.rangeUnderflow)).toBe(true)
  await form.locator('[name="guests"]').fill('4')
  const responseEvent = page.waitForResponse((response) => response.url().endsWith('/api/lead-submissions') && response.request().method() === 'POST')
  await form.locator('button.site-form-submit').click()
  const response = await responseEvent
  console.log('US077 lead response', response.status(), await response.text())
  expect.soft(response.status(), 'Real lead API must accept local synthetic submission').toBe(202)
  const leads = await payload.find({ collection: 'form-submissions', depth: 0, limit: 100, where: { site: { equals: fixture.siteID } } })
  const lead = leads.docs.find((entry: any) => entry.submissionData.some((field: any) => field.value === leadName))
  expect(lead, 'Synthetic lead persisted in Payload').toBeTruthy()
  expect(lead.site).toBe(fixture.siteID)
  expect(new Date(lead.createdAt).getTime()).toBeGreaterThanOrEqual(startedAt)
  expect(lead.enquiryContext.departureId).toBe(String(departure.id))
  expect(lead.enquiryContext.tourId).toBe(String(tour.id))
  expect(lead.enquiryContext.departureDate).toBe(departure.date)
  await expect(page.locator('.site-form-state--success')).toBeVisible()
})

test('TASK04 API rejects mismatched departure and preserves legacy request shape', async ({ request }) => {
  const page = await payload.find({ collection: 'pages', depth: 0, where: { and: [{ site: { equals: fixture.siteID } }, { pathname: { equals: '/lien-he' } }] } })
  const formID = page.docs[0].layout.find((block: any) => block.blockType === 'formBlock').form
  const data = {
    formId: formID,
    idempotencyKey: randomUUID(),
    submissionData: [{ field: 'full-name', value: fixture.prefix }, { field: 'phone', value: '0000000777' }, { field: 'guests', value: '4' }],
    context: { departureId: String(fixture.departures[0].id), tourId: String(fixture.tours[1].id), intent: 'inquiry' },
  }
  const mismatch = await request.post('https://127.0.0.1/api/lead-submissions', { data, headers: { Host: 'wingsgo.vn', Origin: 'https://wingsgo.vn' } })
  console.log('US077 mismatch response', mismatch.status(), await mismatch.text())
  expect.soft(mismatch.status()).toBe(400)
  const legacy = await request.post('https://127.0.0.1/api/lead-submissions', { data: { formId: formID, idempotencyKey: randomUUID(), submissionData: data.submissionData }, headers: { Host: 'wingsgo.vn', Origin: 'https://wingsgo.vn' } })
  console.log('US077 legacy response', legacy.status(), await legacy.text())
  expect(legacy.status()).toBe(202)
})
