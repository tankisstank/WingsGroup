import { expect, test, type Page } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const enabled = process.env.US077_CONTACT_E2E === 'true'
test.skip(!enabled, 'Requires the run-owned PostgreSQL/Redis/Mailpit fixture and isolated local server.')
const evidenceDirectory = path.resolve(process.env.US077_EVIDENCE_DIR || '../us077-shared-contact-20261119')
const fixture = enabled ? JSON.parse(fs.readFileSync(path.join(evidenceDirectory, 'fixture.json'), 'utf8')) : {}
const baseURL = process.env.PLAYWRIGHT_BASE_URL || ''
const received = 'Đã nhận yêu cầu. WingsGo sẽ liên hệ xác nhận chỗ'

const ready = async (page: Page, pathname: string) => {
  if (new URL(baseURL).hostname !== '127.0.0.1' || !['3327', '3337'].includes(new URL(baseURL).port)) throw new Error('Local US077 server only.')
  await page.goto(pathname)
  await expect(page.locator('button[aria-controls="site-contact-dialog"]')).toHaveAttribute('data-client-ready', 'true')
}
const rowCTA = (page: Page, index: number) => page.locator(`a[href*="departureId=${fixture.departures[index]}"][href*="intent=hold-seat"]`).first()
const fill = async (page: Page, marker: string, guests = '4') => {
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel(/Họ và tên|Full name/).fill(marker)
  await dialog.getByLabel(/Số điện thoại|Phone number/).fill('0903000222')
  await dialog.getByLabel(/Số lượng khách|Number of travelers/).fill(guests)
  await expect(dialog.getByRole('checkbox')).toHaveCount(0)
}
const storedLead = (marker: string) => {
  if (!/^US077-[a-z0-9-]+$/i.test(marker)) throw new Error('Invalid QA marker')
  const query = `select coalesce(json_agg(row_to_json(lead)), '[]'::json) from (
    select f.id, f.site_id, f.form_id, f.enquiry_context_tour_id as tour_id,
      f.enquiry_context_departure_id as departure_id, f.enquiry_context_departure_date as departure_date,
      f.enquiry_context_source as source, f.delivery_status,
      (select d.value from form_submissions_submission_data d where d._parent_id=f.id and d.field='guests' limit 1) as guests
    from form_submissions f join form_submissions_submission_data name on name._parent_id=f.id
    where name.field='full-name' and name.value='${marker}') lead;`
  const container = process.env.US077_POSTGRES_CONTAINER || 'us077-contact-pg-20261119'
  if (!['us077-contact-pg-20261119', 'us077-durable-pg-20261119', 'us077-redesign-pg-20261120', 'us077-releaseqa-pg'].includes(container)) throw new Error('Run-owned PostgreSQL container only')
  return JSON.parse(execFileSync('docker', ['exec', container, 'psql', '-U', 'us077', '-d', 'us077_contact', '-Atc', query], { encoding: 'utf8' }))
}

test('desktop selects two schedule rows, preserves route, traps keyboard and restores the exact opener', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await ready(page, '/lich-khoi-hanh')
  const initialURL = page.url()
  for (const index of [0, 1]) {
    const trigger = rowCTA(page, index)
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Yêu cầu giữ chỗ' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText(`${index ? '21' : '20'}/05/2027`)
    await expect(dialog).toContainText('US077 Seoul QA')
    await expect(dialog.getByLabel('Email', { exact: true })).toHaveCount(0)
    await expect(page).toHaveURL(initialURL)
    await dialog.getByRole('button', { name: 'Đóng popup', exact: true }).focus()
    await page.keyboard.press('Shift+Tab')
    await expect(dialog.locator('summary')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
    await expect(trigger).toBeFocused()
  }
})

test('mobile double-click/lost-response retry stores one lead for the second row and keeps focus after success', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await ready(page, '/lich-khoi-hanh')
  await rowCTA(page, 1).click()
  const marker = `US077-${randomUUID()}`
  const dialog = page.getByRole('dialog')
  await fill(page, marker, '5')
  const bodies: any[] = []
  let first = true
  await page.route('**/api/lead-submissions', async (route) => {
    bodies.push(route.request().postDataJSON())
    const response = await route.fetch()
    expect(response.status()).toBe(202)
    if (first) {
      first = false
      await route.abort('failed')
    } else await route.fulfill({ response })
  })
  const submit = dialog.getByRole('button', { name: 'Gửi yêu cầu giữ chỗ', exact: true })
  await submit.click()
  await expect(dialog.getByRole('heading', { name: 'Đang kiểm tra yêu cầu' })).toBeVisible()
  await expect(dialog.getByText(received)).toHaveCount(0)
  const checked = page.waitForRequest((request) => request.url().includes('mode=status'))
  await dialog.getByRole('button', { name: 'Kiểm tra trạng thái' }).click()
  const statusBody = (await checked).postDataJSON()
  await expect(dialog.getByRole('heading', { name: 'Đã nhận yêu cầu giữ chỗ' })).toBeVisible()
  expect(bodies).toHaveLength(1)
  expect(bodies[0].idempotencyKey).toBe(statusBody.idempotencyKey)
  await expect(dialog.getByRole('heading', { name: 'Đã nhận yêu cầu giữ chỗ' })).toBeFocused()
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest('dialog')))).toBe(true)
  const leads = storedLead(marker)
  expect(leads).toHaveLength(1)
  expect(leads[0]).toMatchObject({
    site_id: fixture.siteID, form_id: fixture.formID, tour_id: String(fixture.tourID),
    departure_id: String(fixture.departures[1]), departure_date: '2027-05-21', source: 'schedule', guests: '5',
  })
  await page.screenshot({ path: path.join(evidenceDirectory, 'mobile-received.png') })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  fs.writeFileSync(path.join(evidenceDirectory, 'e2e-saved-lead.json'), JSON.stringify({ checkedAt: new Date().toISOString(), marker, leads }, null, 2))
})

test('homepage, catalog navigation, landing CTA and tour-detail CTA use the shared popup without hijacking direct channels', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await ready(page, '/')
  await page.getByRole('link', { name: 'Gửi yêu cầu QA', exact: true }).click()
  await expect(page.getByRole('dialog').getByLabel(/Họ và tên/)).toBeVisible()
  await expect(page.getByRole('dialog').locator('a[href^="tel:"]')).toHaveCount(3)
  await expect(page.getByRole('dialog').locator('a[href^="https://zalo.me/"]')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await ready(page, '/tour')
  await expect(page).toHaveURL(`${baseURL}/`)
  await ready(page, '/us077-landing')
  const landingCTA = page.getByRole('link', { name: 'Gửi yêu cầu QA', exact: true })
  await landingCTA.click()
  await expect(page.getByRole('dialog').getByLabel(/Họ và tên/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(landingCTA).toBeFocused()
  await ready(page, '/tour/us077-seoul')
  const row = page.locator('[data-od-id="tour-departure-cta"]').filter({ visible: true }).nth(1)
  await row.click()
  const dialog = page.getByRole('dialog', { name: 'Yêu cầu giữ chỗ' })
  await expect(dialog).toContainText('21/05/2027')
  await expect(dialog.getByLabel(/Số lượng khách/)).toHaveValue('2')
  await page.screenshot({ path: path.join(evidenceDirectory, 'desktop-hold-request.png') })
})

test('local site aliases preserve both GET form resolution and POST persistence', async ({ page }) => {
  await ready(page, '/wingsgo/us077-landing')
  await page.getByRole('link', { name: 'Gửi yêu cầu QA', exact: true }).click()
  const config = page.waitForResponse((response) => response.url().includes('/wingsgo/api/wingsgo-contact-form') && response.status() === 200)
  await expect(page.getByRole('dialog').getByLabel(/Họ và tên/)).toBeVisible()
  await config
  const marker = `US077-${randomUUID()}`
  await fill(page, marker)
  const sent = page.waitForResponse((response) => response.url().includes('/wingsgo/api/lead-submissions') && response.request().method() === 'POST')
  await page.getByRole('dialog').getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
  expect((await sent).status()).toBe(202)
  await expect(page.getByRole('dialog').getByText(received)).toBeVisible()
  expect(storedLead(marker)).toHaveLength(1)
})

test('English entry follows the existing Vietnamese-publication fallback and preserves the contact-page route', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await ready(page, '/en/lien-he')
  await expect(page).toHaveURL(`${baseURL}/lien-he`)
  await page.getByRole('button', { name: 'Liên hệ', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel(/Họ và tên/)).toBeVisible()
  await expect(dialog.getByRole('link', { name: 'Mở trang liên hệ' })).toHaveAttribute('href', '/lien-he')
  await page.screenshot({ path: path.join(evidenceDirectory, 'english-fallback-mobile.png') })
  await dialog.getByRole('link', { name: 'Mở trang liên hệ' }).click()
  await expect(page).toHaveURL(`${baseURL}/lien-he`)
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(page.getByRole('heading', { name: 'Nhận tư vấn và báo giá' })).toBeVisible()
})
