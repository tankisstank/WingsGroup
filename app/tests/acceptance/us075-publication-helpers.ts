import { expect as baseExpect, test } from '@playwright/test'
import type { Us075Fixture } from '../../scripts/us075-acceptance-fixtures'
import { authoring, baseURL, login, openProduct, publicText, saveDraft, selectTab } from './us075-browser-helpers'

const expect = baseExpect.configure({ timeout: 20000 })

export function registerUs075PublicationTests(getFixture: () => Us075Fixture) {
test.describe('WingsGo publication and saved draft isolation', () => {
  test.describe.configure({ mode: 'default' })
  let fixture: Us075Fixture
  test.beforeAll(() => {
    fixture = getFixture()
  })

  test('manager publishes the exact selected departure with wrapper and tour', async ({ page, browser }, testInfo) => {
    const product = await openProduct(page, fixture, 'go-authoring', 'manager')
    await page.locator('#field-title').fill(`${product.slug} Published marker`)
    await saveDraft(page, product.id, { title: `${product.slug} Published marker` })
    const state = await (await page.request.get(`${baseURL}/api/tour-authoring/${product.id}?locale=vi`)).json()
    const result = await authoring(page.request, product.id, 'publish', { revision: state.revision, departureIDs: [fixture.departures.go[0]] })
    expect(result.committed).toBe(true)
    expect(result.product.status).toBe('published')
    expect(result.wrapper.status).toBe('published')
    const selected = result.departures.find((departure: any) => departure.id === fixture.departures.go[0])
    expect(selected.status).toBe('published')
    expect(result.departures.find((departure: any) => departure.id === fixture.departures.go[1]).status).toBe('draft')
    const anonymous = await browser.newContext()
    try {
      const publicPage = await anonymous.newPage()
      expect(await publicText(publicPage, fixture)).toContain(`${product.slug} Published marker`)
      await publicPage.screenshot({ path: testInfo.outputPath('published.png'), fullPage: true })
    } finally {
      await anonymous.close()
    }
  })

  test('editor Save then Preview reads latest persisted draft while anonymous retains published', async ({ page, browser }, testInfo) => {
    const product = await openProduct(page, fixture, 'go-authoring', 'goEditor')
    const title = `${fixture.prefix} SAVED DRAFT ${Date.now()}`
    await page.locator('#field-title').fill(title)
    await expect(page.getByText('Có thay đổi chưa lưu.', { exact: false })).toBeVisible()
    await saveDraft(page, product.id, { title })
    await page.reload()
    await expect(page.locator('#field-title')).toHaveValue(title)
    await selectTab(page, 'Lịch bay & xuất bản')
    const previewLink = page.getByRole('link', { name: 'Xem preview bản nháp', exact: true })
    await expect(previewLink).toBeVisible()
    await previewLink.click()
    await expect(page.locator('body')).toContainText(title, { timeout: 30000 })
    const previewURL = new URL(page.url())
    expect(['wingsgo.local', 'wingsgo.vn'].includes(previewURL.hostname) || (previewURL.hostname === 'localhost' && previewURL.pathname.startsWith('/wingsgo/tour/'))).toBe(true)
    await expect(page.locator('[data-preview-status]')).toHaveAttribute('data-preview-status', 'draft')
    await expect(page.locator('body')).toContainText(/bản nháp|draft/i)
    await page.screenshot({ path: testInfo.outputPath('latest-saved-preview.png'), fullPage: true })
    const anonymous = await browser.newContext()
    try {
      const publicPage = await anonymous.newPage()
      const text = await publicText(publicPage, fixture)
      expect(text).toContain(`${product.slug} Published marker`)
      expect(text).not.toContain(title)
    } finally {
      await anonymous.close()
    }
  })

  test('changing published slug provisions matching wrapper and produces actual HTTP 301', async ({ page, browser }, testInfo) => {
    await login(page.request, fixture, 'goEditor')
    const product = fixture.products['go-authoring']
    const nextSlug = `${product.slug}-moved`
    const saved = await page.request.patch(`${baseURL}/api/tour-products/${product.id}?locale=vi&draft=true`, { data: { slug: nextSlug, _status: 'draft' } })
    expect(saved.ok(), await saved.text()).toBeTruthy()
    const provisioned = await authoring(page.request, product.id, 'provision')
    expect(provisioned.wrapper.path).toBe(`/tour/${nextSlug}`)
    const published = await authoring(page.request, product.id, 'publish', { revision: provisioned.revision, departureIDs: [fixture.departures.go[0]] })
    expect(published.committed).toBe(true)
    const redirects = await (await page.request.get(`${baseURL}/api/redirects?where[from][equals]=/tour/${product.slug}&depth=0`)).json()
    expect(redirects.docs).toHaveLength(1)
    expect(redirects.docs[0]).toMatchObject({ from: `/tour/${product.slug}`, type: '301', to: { type: 'custom', url: `/tour/${nextSlug}` } })
    const anonymous = await browser.newContext()
    try {
      const publicPage = await anonymous.newPage()
      const response = await publicPage.request.get(`${baseURL}/tour/${product.slug}`, { headers: { Host: 'wingsgo.local:3196' }, maxRedirects: 0 })
      expect(response.status(), await response.text()).toBe(301)
      expect(response.headers().location).toContain(`/tour/${nextSlug}`)
      const target = await publicPage.goto(`http://wingsgo.local:3196/tour/${nextSlug}`)
      expect(target?.status()).toBe(200)
      await expect(publicPage.locator('body')).toContainText(`${fixture.prefix} SAVED DRAFT`)
      await publicPage.screenshot({ path: testInfo.outputPath('redirect-target.png'), fullPage: true })
    } finally {
      await anonymous.close()
    }
  })
})
}
