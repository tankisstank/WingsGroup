import { expect, test, type Page } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

test.skip(process.env.US077_CONTACT_E2E !== 'true', 'Owned local PostgreSQL/Redis/Mailpit fixture only')
const directory = process.env.US077_EVIDENCE_DIR || ''
const evidenceFolder = /us077-(hold-redesign|production)-\d{8}$/.test(path.basename(directory))
const fixture = directory ? JSON.parse(fs.readFileSync(path.join(directory, 'fixture.json'), 'utf8')) : {}
const title = 'Đã nhận yêu cầu giữ chỗ'
let pageErrors: string[] = []
let consoleErrors: string[] = []
test.beforeEach(({ page }) => {
  pageErrors = []
  consoleErrors = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()) })
})
test.afterEach(({ page }, info) => {
  if (evidenceFolder) fs.appendFileSync(path.join(directory, 'browser-errors.jsonl'), `${JSON.stringify({ checkedAt: new Date().toISOString(), title: info.title, url: page.url(), pageErrors, consoleErrors })}\n`)
  expect(pageErrors).toEqual([])
})
const open = async (page: Page) => {
  const origin = new URL(process.env.PLAYWRIGHT_BASE_URL || '')
  if (!['127.0.0.1:3327', '127.0.0.1:3337'].includes(origin.host) || !evidenceFolder) throw new Error('Unsafe E2E target')
  await page.goto('/lich-khoi-hanh?qa=hold-redesign')
  await expect(page.locator('[aria-controls="site-contact-dialog"]')).toHaveAttribute('data-client-ready', 'true')
  await page.locator(`a[href*="departureId=${fixture.departures[1]}"][href*="intent=hold-seat"]`).first().click()
  await expect(page.getByRole('dialog').getByLabel('Họ và tên')).toBeVisible()
}
const fill = async (page: Page) => {
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Họ và tên').fill('US077-redesign-isolated')
  await dialog.getByLabel('Số điện thoại').fill('0903000222')
  await dialog.getByRole('checkbox').check()
}
const saved = (body: any) => ({ status: 'saved', receipt: {
  tourId: body.context.tourId, departureId: body.context.departureId,
  departureDate: body.context.departureDate, tourTitle: 'US077 Seoul QA',
  guests: Number(body.context.guests), phoneMasked: '090 ••• 222',
} })

test('form, inline errors and discard preserve the real page URL/filter/scroll and keyboard context', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await open(page)
  const url = page.url()
  const scroll = await page.evaluate(() => window.scrollY)
  const dialog = page.getByRole('dialog')
  const dimensions = await dialog.boundingBox()
  expect(dimensions!.width).toBeLessThanOrEqual(500)
  await page.screenshot({ path: path.join(directory, 'redesign-desktop-form.png') })
  await dialog.getByRole('button', { name: 'Gửi yêu cầu giữ chỗ' }).click()
  await expect(dialog.getByLabel('Họ và tên')).toBeFocused()
  await expect(dialog.getByLabel('Họ và tên')).toHaveAttribute('aria-invalid', 'true')
  await expect(dialog.getByLabel('Họ và tên')).toHaveAttribute('aria-describedby', 'hold-full-name-error')
  await page.screenshot({ path: path.join(directory, 'redesign-inline-errors.png') })
  await fill(page)
  await page.keyboard.press('Escape')
  await expect(dialog.getByRole('heading', { name: 'Bạn muốn dừng nhập?' })).toBeFocused()
  await page.screenshot({ path: path.join(directory, 'redesign-discard.png') })
  await page.keyboard.press('Escape')
  await expect(dialog.getByLabel('Họ và tên')).toHaveValue('US077-redesign-isolated')
  await dialog.getByRole('button', { name: 'Đóng popup' }).click()
  await dialog.getByRole('button', { name: 'Xóa thông tin và đóng' }).click()
  await expect(dialog).not.toBeVisible()
  await expect(page).toHaveURL(url)
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll)
  expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toContain(`departureId=${fixture.departures[1]}`)
})

test('finite sending deadline, late reply, unknown lookup and same-key check recover without a second send', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page)
  let finish!: () => void
  const gate = new Promise<void>((resolve) => { finish = resolve })
  let body: any
  let sendCount = 0
  let found = false
  await page.route('**/api/lead-submissions', async (route) => {
    sendCount += 1
    body = route.request().postDataJSON()
    await gate
    await route.fulfill({ json: { status: 'accepted' }, status: 202 }).catch(() => undefined)
  })
  await page.route('**/api/lead-submissions?mode=status', async (route) => {
    expect(route.request().postDataJSON().idempotencyKey).toBe(body.idempotencyKey)
    await route.fulfill({ json: found ? saved(body) : { status: 'unknown' } })
  })
  await fill(page)
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Gửi yêu cầu giữ chỗ' }).dblclick()
  await expect(dialog.getByRole('button', { name: 'Đang gửi yêu cầu…' })).toBeDisabled()
  await page.screenshot({ path: path.join(directory, 'redesign-sending-mobile.png') })
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('heading', { name: 'Đang kiểm tra yêu cầu' })).toBeVisible({ timeout: 20_000 })
  finish()
  await dialog.getByRole('button', { name: 'Kiểm tra trạng thái' }).click()
  await expect(dialog.getByRole('button', { name: 'Kiểm tra trạng thái', exact: true })).toBeEnabled()
  await expect(dialog.getByRole('heading', { name: title })).toHaveCount(0)
  await page.screenshot({ path: path.join(directory, 'redesign-uncertain-mobile.png') })
  found = true
  await dialog.getByRole('button', { name: 'Kiểm tra trạng thái' }).click()
  await expect(dialog.getByRole('heading', { name: title })).toBeFocused()
  await expect(dialog).toContainText('090 ••• 222')
  await expect(dialog).not.toContainText('0903000222')
  expect(sendCount).toBe(1)
})

test('confirmed not-saved permits same-key retry; business sold-out displays only the selected row', async ({ page }) => {
  await open(page)
  const bodies: any[] = []
  await page.route('**/api/lead-submissions', async (route) => {
    bodies.push(route.request().postDataJSON())
    await route.fulfill(bodies.length === 1 ? { status: 422, json: { status: 'not_saved', code: 'invalid_hold_fields' } }
      : { status: 409, json: { code: 'departure_sold_out', context: bodies[0].context } })
  })
  await fill(page)
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Gửi yêu cầu giữ chỗ' }).click()
  await expect(dialog.getByRole('heading', { name: 'Yêu cầu chưa được lưu' })).toBeVisible()
  await expect(dialog.getByLabel('Họ và tên')).toHaveValue('US077-redesign-isolated')
  await page.screenshot({ path: path.join(directory, 'redesign-not-saved.png') })
  await dialog.getByRole('button', { name: 'Thử gửi lại' }).click()
  await expect(dialog.getByRole('heading', { name: 'Đợt khởi hành đã hết chỗ' })).toBeVisible()
  await expect(dialog).toContainText('21/05/2027')
  expect(bodies[1].idempotencyKey).toBe(bodies[0].idempotencyKey)
  await page.screenshot({ path: path.join(directory, 'redesign-sold-out.png') })
  await dialog.getByRole('button', { name: 'Xem lịch khởi hành' }).click()
  await expect(dialog).not.toBeVisible()
})

for (const size of [{ width: 768, height: 1024 }, { width: 390, height: 600 }, { width: 320, height: 480 }]) {
  test(`long tour, low viewport and scrollable controls at ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.route('**/api/wingsgo-contact-form?*', async (route) => {
      const result = await route.fetch()
      const body = await result.json()
      body.context.tourTitle = 'Hành trình khám phá Seoul và những điểm đến đặc sắc dành cho gia đình với lịch khởi hành đã chọn'
      await route.fulfill({ response: result, json: body })
    })
    await open(page)
    const dialog = page.getByRole('dialog')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
    await dialog.getByRole('button', { name: 'Gửi yêu cầu giữ chỗ' }).scrollIntoViewIfNeeded()
    await expect(dialog.getByRole('button', { name: 'Gửi yêu cầu giữ chỗ' })).toBeInViewport()
    await dialog.locator('summary').click()
    await expect(dialog.locator('details[open]')).toBeVisible()
    await page.screenshot({ path: path.join(directory, `redesign-${size.width}-low.png`) })
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
  })
}

test('200-percent CSS zoom preserves access to the primary action', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await open(page)
  await page.evaluate(() => { document.documentElement.style.zoom = '2' })
  const submit = page.getByRole('dialog').getByRole('button', { name: 'Gửi yêu cầu giữ chỗ' })
  await submit.scrollIntoViewIfNeeded()
  await expect(submit).toBeInViewport()
  await page.screenshot({ path: path.join(directory, 'redesign-zoom200.png') })
})

for (const width of [1440, 390]) {
  test(`decision/sticky CTA inherits the selected guest count at width${width}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('/tour/us077-seoul')
    await expect(page.locator('[aria-controls="site-contact-dialog"]')).toHaveAttribute('data-client-ready', 'true')
    await page.getByLabel('Số khách dự kiến').fill('7')
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
    const cta = page.locator(width === 390 ? '[data-od-id="tour-sticky-primary-cta"]' : '[data-od-id="tour-decision-primary-cta"]')
    await expect(cta).toHaveAttribute('href', /guests=7/)
    const selection = new URL((await cta.getAttribute('href'))!, 'http://127.0.0.1:3327').searchParams
    const url = page.url()
    await cta.click()
    const dialog = page.getByRole('dialog', { name: 'Yêu cầu giữ chỗ' })
    await expect(dialog.getByLabel('Số lượng khách')).toHaveValue('7')
    await expect(dialog).toContainText(selection.get('departureDate')!.split('-').reverse().join('/'))
    await expect(page).toHaveURL(url)
    await page.keyboard.press('Escape')
    await expect(cta).toBeFocused()
  })
}

test('tour advice stays available with an unresolved hold for the same departure', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/tour/us077-seoul')
  await expect(page.locator('[aria-controls="site-contact-dialog"]')).toHaveAttribute('data-client-ready', 'true')
  const primary = page.locator('[data-od-id="tour-decision-primary-cta"]')
  const advice = page.locator('[data-od-id="tour-decision-consultation-trigger"]')
  const primaryParams = new URL((await primary.getAttribute('href'))!, page.url()).searchParams
  const adviceParams = new URL((await advice.getAttribute('href'))!, page.url()).searchParams
  expect(primaryParams.get('departureId')).toBeTruthy()
  expect(adviceParams.get('departureId')).toBe(primaryParams.get('departureId'))
  await page.route('**/api/lead-submissions', (route) => route.abort())
  await primary.click()
  await fill(page)
  await page.getByRole('button', { name: 'Gửi yêu cầu giữ chỗ' }).click()
  await expect(page.getByRole('heading', { name: 'Đang kiểm tra yêu cầu' })).toBeVisible()
  await page.getByRole('button', { name: 'Quay lại lịch khởi hành' }).click()
  await advice.click()
  await expect(page.locator('[data-od-id="tour-consultation-dialog"]')).toBeVisible()
  await expect(page.locator('#site-contact-dialog[open]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(advice).toBeFocused()
  await expect(page.locator('[data-od-id="tour-consultation-dialog"]')).not.toBeVisible()
  await primary.click()
  await expect(page.getByRole('heading', { name: 'Đang kiểm tra yêu cầu' })).toBeVisible()
})

test('direct contact-page hold fallback renders guests and submits the original selection', async ({ page }) => {
  await page.goto(`/lien-he?intent=hold-seat&tourId=${fixture.tourID}&departureId=${fixture.departures[1]}&departureDate=2027-05-21&guests=6&source=schedule`)
  const form = page.locator('form').filter({ has: page.locator('input[name="full-name"]') })
  await expect(form.getByLabel(/Số lượng khách/)).toHaveValue('6')
  await form.getByLabel(/Họ và tên/).fill('US077-direct-fallback')
  await form.getByLabel(/Số điện thoại/).fill('0903000222')
  await form.getByRole('checkbox').check()
  const sent = page.waitForResponse((response) => response.url().includes('/api/lead-submissions') && response.request().method() === 'POST')
  await form.locator('button[type="submit"]').click()
  const response = await sent
  expect(response.status()).toBe(202)
  expect(response.request().postDataJSON().submissionData).toContainEqual({ field: 'guests', value: '6' })
  expect(response.request().postDataJSON().context).toMatchObject({ tourId: String(fixture.tourID), departureId: String(fixture.departures[1]) })
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
