import { expect as baseExpect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { registerUs075PublicationTests } from './us075-publication-helpers'
import { registerUs075ResponsiveTests } from './us075-responsive-helpers'
import { registerUs075FailureEvidence } from './us075-evidence'
import { registerUs075SecurityTests } from './us075-security-helpers'
import type { Us075Fixture } from '../../scripts/us075-acceptance-fixtures'
import { baseURL, login, openProduct, readFixture, saveDraft, selectTab } from './us075-browser-helpers'

const expect = baseExpect.configure({ timeout: 20000 })

test.setTimeout(90000)

registerUs075FailureEvidence()

let fixture: Us075Fixture

test.beforeAll(async () => {
  fixture = await readFixture()
})

test('PostgreSQL provision, relink and publish rollback evidence belongs to this fixture', async ({}, testInfo) => {
  const proof = JSON.parse(await readFile('artifacts/us075-postgres-proof.json', 'utf8'))
  expect(proof.prefix).toBe(fixture.prefix)
  expect(proof.status).toBe('passed')
  for (const name of ['provisionRollback', 'provisionIdempotent', 'relinkRollback', 'relink', 'publishRollback', 'redirectPublishRollback']) {
    expect(proof.gates[name].pass, name).toBe(true)
  }
  await testInfo.attach('real-postgres-proof', { body: JSON.stringify(proof, null, 2), contentType: 'application/json' })
})

for (const [role, code, locale] of [
  ['superAdmin', 'wings-go', 'vi'],
  ['manager', 'wing-side', 'en'],
  ['goEditor', 'wings-go', 'vi'],
  ['sideEditor', 'wing-side', 'en'],
] as const) {
  test(`${role} creates ${code} ${locale} draft with itinerary through CMS`, async ({ page }, testInfo) => {
    await login(page.request, fixture, role)
    await page.goto(`${baseURL}/admin/collections/tour-products/create?locale=${locale}`)
    await expect(page.locator('#field-title')).toBeVisible()
    if (role === 'superAdmin' || role === 'manager') {
      const site = page.locator('#field-site select')
      await expect(site).toBeVisible()
      await expect(site.getByRole('option', { name: fixture.sites['wing-side'].name, exact: true })).toHaveCount(1)
      await expect(site.getByRole('option', { name: fixture.sites['wings-go'].name, exact: true })).toHaveCount(1)
      await site.selectOption(String(fixture.sites[code].id))
    } else {
      await expect(page.locator('#field-site output')).toContainText(fixture.sites[code].name)
      await expect(page.locator('#field-site select')).toHaveCount(0)
    }
    const title = `${fixture.prefix}-${role.toLowerCase()}-${Date.now()}`
    await page.locator('#field-title').fill(title)
    await page.locator('#field-durationDays').fill('1')
    await page.locator('#field-durationNights').fill('0')
    await page.locator('#field-market').getByRole('combobox').click()
    await page.getByRole('option', { name: 'Việt Nam', exact: true }).click()
    await selectTab(page, 'Tổng quan')
    await page.locator('#field-summary').fill(`${title} synthetic summary`)
    await selectTab(page, 'Lịch trình')
    await page.getByRole('button', { name: /^(Add|Thêm): Itinerary Day$/i }).click()
    const day = page.locator('#field-itineraryDays__0__dayNumber')
    await expect(day).toBeVisible()
    await day.fill('1')
    await page.locator('#field-itineraryDays__0__title').fill(`${title} day one`)
    await page.locator('#field-itineraryDays__0__summary').fill('Synthetic day itinerary')
    const doc = await saveDraft(page)
    expect(doc.site.id ?? doc.site).toBe(fixture.sites[code].id)
    expect(doc._status).toBe('draft')
    await expect(page).toHaveURL(new RegExp('/tour-products/' + doc.id + '(?:[?]|$)'))
    await page.reload()
    await expect(page.locator('#field-title')).toHaveValue(title)
    await selectTab(page, 'Lịch trình')
    const persisted = await page.request.get(`${baseURL}/api/tour-products/${doc.id}?locale=${locale}&draft=true&depth=0`)
    const data = await persisted.json()
    expect(data.itineraryDays[0]).toMatchObject({ dayNumber: 1, title: `${title} day one`, summary: 'Synthetic day itinerary' })
    expect(data.tourType ?? null).toBeNull()
    await page.screenshot({ path: testInfo.outputPath(`${role}-created.png`), fullPage: true })
  })
}

for (const [key, role] of [['go', 'goEditor'], ['side', 'sideEditor']] as const) {
  test(`${key} gallery removes and adds the intended media then saves and reloads`, async ({ page }, testInfo) => {
    const product = await openProduct(page, fixture, `${key}-authoring`, role)
    await selectTab(page, 'Tổng quan')
    const gallery = page.locator('#field-gallery')
    const selected = page.getByLabel('Ảnh gallery đã chọn', { exact: true })
    await expect(selected.locator('article')).toHaveCount(1)
    await selected.getByRole('button', { name: /^Gỡ ảnh / }).click()
    await expect(page.getByText('Chưa có ảnh gallery · 0 ảnh.', { exact: false })).toBeVisible()
    for (const index of [0, 1]) {
      const filename = `${fixture.prefix}-${key}-${index}.png`
      await gallery.getByRole('combobox').fill(filename)
      await page.getByRole('option').filter({ hasText: filename }).click()
    }
    await expect(selected.locator('article')).toHaveCount(2)
    await selected.getByRole('button', { name: `Gỡ ảnh ${fixture.prefix}-${key}-0.png`, exact: true }).click()
    await expect(selected.locator('article')).toHaveCount(1)
    const name = `${fixture.prefix}-${key}-1.png`
    await expect(selected.getByRole('img')).toHaveAttribute('alt', name)
    const doc = await saveDraft(page, product.id, { gallery: [fixture.media[key][1]] })
    expect(doc.gallery.map((media: any) => media.id ?? media)).toEqual([fixture.media[key][1]])
    await page.reload()
    await selectTab(page, 'Tổng quan')
    await expect(selected.getByRole('img')).toHaveAttribute('alt', name)
    const data = await (await page.request.get(`${baseURL}/api/tour-products/${product.id}?locale=${product.locale}&draft=true&depth=0`)).json()
    expect(data.gallery).toEqual([fixture.media[key][1]])
    expect(data.tourType).toBe('private')
    await page.screenshot({ path: testInfo.outputPath(`${key}-gallery.png`), fullPage: true })
  })

  test(`${key} quick-add persists and freshness shows all three states`, async ({ page }, testInfo) => {
    const product = await openProduct(page, fixture, `${key}-authoring`, role)
    await selectTab(page, 'Lịch bay & xuất bản')
    const departures = page.getByRole('region', { name: 'Quản lý ngày khởi hành', exact: true })
    for (const label of ['Xác minh còn hiệu lực', 'Đã hết hạn · public có thể hiển thị Liên hệ tư vấn', 'Cần xác minh']) {
      await expect(departures.getByRole('cell', { name: label, exact: true }).first()).toBeVisible()
    }
    await departures.getByRole('button', { name: 'Thêm lịch', exact: true }).click()
    const form = departures.getByRole('group', { name: 'Form lịch khởi hành' })
    const inventory = await (await page.request.get(`${baseURL}/api/tour-departures?where[tourProduct][equals]=${product.id}&draft=true&depth=0&limit=1000`)).json()
    const usedDates = new Set(inventory.docs.map((departure: { departureDate: string }) => departure.departureDate.slice(0, 10)))
    const dates: string[] = []
    for (let offset = 0; dates.length < 2 && offset < 365; offset += 1) {
      const date = new Date(Date.UTC(2027, 3, 15 + offset)).toISOString().slice(0, 10)
      if (!usedDates.has(date)) dates.push(date)
    }
    expect(dates).toHaveLength(2)
    const created: Array<{ id: number; city: string }> = []
    for (const index of [0, 1]) {
      const city = `${fixture.prefix}-${key}-quick-${Date.now()}-${index}`
      await form.getByLabel('Ngày khởi hành', { exact: true }).fill(dates[index])
      await form.getByLabel('Điểm đi', { exact: true }).fill(city)
      await form.getByLabel('Giá', { exact: true }).fill('13.000.000')
      const saved = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/tour-departures' && response.request().method() === 'POST')
      await form.getByRole('button', { name: index === 0 ? 'Lưu & thêm tiếp' : 'Lưu & hoàn tất', exact: true }).click()
      const response = await saved
      expect(response.status()).toBe(201)
      await expect(departures.getByRole('row').filter({ hasText: city })).toBeVisible()
      const result = await page.request.get(`${baseURL}/api/tour-departures?where[tourProduct][equals]=${product.id}&where[departureCity][equals]=${city}&locale=${product.locale}&draft=true&depth=0`)
      expect(result.ok()).toBeTruthy()
      const records = await result.json()
      expect(records.docs).toHaveLength(1)
      const doc = records.docs[0]
      expect(doc.priceFrom).toBe(13000000)
      expect(doc._status).toBe('draft')
      expect(doc.site.id ?? doc.site).toBe(product.site)
      expect(doc.tourProduct.id ?? doc.tourProduct).toBe(product.id)
      await expect(departures.getByRole('row').filter({ hasText: city })).toContainText('Cần xác minh')
      created.push({ id: doc.id, city })
      if (index === 0) await expect(form.getByLabel('Ngày khởi hành', { exact: true })).toHaveValue('')
    }
    await page.reload()
    for (const record of created) {
      await expect(departures.getByRole('row').filter({ hasText: record.city })).toContainText('13.000.000')
      const persisted = await (await page.request.get(`${baseURL}/api/tour-departures/${record.id}?draft=true&depth=0&locale=${product.locale}`)).json()
      expect(persisted.departureCity).toBe(record.city)
      expect(persisted.priceFrom).toBe(13000000)
    }
    const all = await (await page.request.get(`${baseURL}/api/tour-departures?where[tourProduct][equals]=${product.id}&draft=true&depth=0&limit=100`)).json()
    expect(all.totalDocs).toBeGreaterThanOrEqual(5)
    await page.screenshot({ path: testInfo.outputPath(`${key}-quickadd.png`), fullPage: true })
  })
}

registerUs075PublicationTests(() => fixture)

registerUs075SecurityTests(() => fixture)




registerUs075ResponsiveTests(() => fixture)
