import { expect, type APIRequestContext, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import type { Us075Fixture } from '../../scripts/us075-acceptance-fixtures'
import { assertUs075Database } from '../../scripts/us075-database-guard'

export const baseURL = 'http://localhost:3196'

export async function readFixture() {
  assertUs075Database()
  const fixture = JSON.parse(await readFile('artifacts/us075-fixtures.json', 'utf8')) as Us075Fixture
  expect(fixture.prefix).toMatch(/^us075-20261105-/)
  expect(Object.keys(fixture.users)).toHaveLength(4)
  return fixture
}

export async function login(request: APIRequestContext, fixture: Us075Fixture, role: string) {
  const user = fixture.users[role]
  const response = await request.post(`${baseURL}/api/users/login`, { data: { email: user.email, password: user.password } })
  expect(response.status(), await response.text()).toBe(200)
  const body = await response.json()
  expect(body.user.id).toBe(user.id)
  if (role === 'superAdmin') expect(body.user.sites).toEqual([])
  return body
}

export async function openProduct(page: Page, fixture: Us075Fixture, key: string, role: string) {
  await login(page.request, fixture, role)
  const product = fixture.products[key]
  await page.goto(`${baseURL}/admin/collections/tour-products/${product.id}?locale=${product.locale}`)
  await expect(page.locator('#field-title')).toBeVisible({ timeout: 20000 })
  await expect(page.locator('#field-title')).toBeEnabled({ timeout: 20000 })
  return product
}

export async function selectTab(page: Page, label: string) {
  await page.getByRole('button', { name: label, exact: true }).click()
}

export async function saveDraft(page: Page, productID?: number, expected?: Record<string, unknown>) {
  const button = page.getByRole('button', { name: /^(Save Draft|Lưu bản nháp|Lưu nháp)$/i })
  if (productID && await button.count() === 0) {
    expect(expected, 'Existing records use configured autosave; require exact persisted values').toBeTruthy()
    let persisted: Record<string, any> = {}
    const locale = new URL(page.url()).searchParams.get('locale') || 'vi'
    await expect.poll(async () => {
      const response = await page.request.get(`${baseURL}/api/tour-products/${productID}?locale=${locale}&draft=true&depth=0`)
      expect(response.ok()).toBeTruthy()
      persisted = await response.json()
      return Object.fromEntries(Object.keys(expected!).map((key) => [key, persisted[key]]))
    }, { timeout: 20000 }).toEqual(expected)
    return persisted
  }
  const saved = page.waitForResponse((response) => {
    const url = new URL(response.url())
    return url.pathname === `/api/tour-products${productID ? `/${productID}` : ''}` && ['POST', 'PATCH'].includes(response.request().method())
  })
  await button.click()
  const response = await saved
  expect(response.ok(), await response.text()).toBeTruthy()
  return (await response.json()).doc
}
export async function authoring(request: APIRequestContext, id: number, action: string, extra = {}) {
  const response = await request.post(`${baseURL}/api/tour-authoring/${id}`, {
    headers: { Origin: baseURL },
    data: { action, locale: 'vi', ...extra },
  })
  expect(response.status(), await response.text()).toBe(200)
  return response.json()
}

export async function publicText(page: Page, fixture: Us075Fixture) {
  const product = fixture.products['go-authoring']
  const response = await page.goto(`http://wingsgo.local:3196/tour/${product.slug}`)
  expect(response?.status()).toBe(200)
  return page.locator('body').innerText()
}
