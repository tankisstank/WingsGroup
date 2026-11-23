import { expect, test } from '@playwright/test'

test.skip(process.env.PLAYWRIGHT_BASE_URL !== 'https://wingside.vn', 'Read-only public WingSide checks')
// Local tenant suites map public hosts to loopback. This read-only suite uses public DNS.
test.use({ launchOptions: { args: [], executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } })

for (const width of [390, 768, 1440]) {
  test(`public journey navigation at ${width}px`, async ({ page }) => {
    test.setTimeout(150_000)
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/journeys')
    const cards = page.locator('article.ws-journeys-card')
    const before = await cards.count()
    expect(before).toBeGreaterThan(0)
    const total = Number((await page.locator('#journeys-results-title').innerText()).match(/\d+/)?.[0])
    if (total > before) {
      await page.getByRole('button', { name: 'Load more journeys' }).click()
      await expect.poll(() => cards.count()).toBeGreaterThan(before)
      const paths = await cards.locator('a.ws-journeys-card__detail').evaluateAll((links) =>
        links.map((link) => link.getAttribute('href')),
      )
      expect(new Set(paths).size).toBe(paths.length)
    }
    const destination = page.locator('select[name="destination"]')
    await destination.selectOption('hanoi')
    await expect(page).toHaveURL(/destination=hanoi/)
    await page.reload()
    await expect(destination).toHaveValue('hanoi')
    const shared = page.url()
    const detail = cards.first().locator('a.ws-journeys-card__detail')
    await expect(detail).toHaveAttribute('href', /destination=hanoi/)
    await detail.click()
    await expect(page).toHaveURL(/\/tour\/.*destination=hanoi/)
    await expect(page.locator('main h1')).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(shared)
    await expect(destination).toHaveValue('hanoi')

    const search = 'ws-qa-no-match'
    await page.goto(`/journeys?q=${search}`)
    await expect(cards).toHaveCount(0)
    await page.getByRole('link', { name: 'Share this brief' }).click()
    await expect(page).toHaveURL(/\/plan-your-trip\?/)
    expect(new URL(page.url()).searchParams.get('q')).toBe(search)
    const form = page.locator('.ws-hifi-plan-form form')
    await expect(form).toHaveAttribute('data-ws-enquiry-context', /ws-qa-no-match/)
    const context = JSON.parse((await form.getAttribute('data-ws-enquiry-context'))!)
    expect(context).toMatchObject({ source: 'journeys', discovery: { q: search } })
  })
}

test('switches to each published language with the selected filters intact', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const locale of ['vi', 'es', 'it', 'pt']) {
    await page.goto('/journeys?destination=hanoi&style=culture')
    await page.getByRole('button', { name: 'Open navigation' }).click()
    const languages = page.getByRole('navigation', { name: 'Language switcher' })
    await languages.getByRole('link', { name: new RegExp(`\\(${locale}\\)`) }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', locale)
    const url = new URL(page.url())
    expect(url.pathname).toBe(`/${locale}/journeys`)
    expect(url.searchParams.get('destination')).toBe('hanoi')
    expect(url.searchParams.get('style')).toBe('culture')
    await expect(page.locator('select[name="destination"]')).toHaveValue('hanoi')
    await expect(page.locator('select[name="style"]')).toHaveValue('culture')
    await expect(page.locator('a.ws-journeys-card__detail').first()).toHaveAttribute('href', new RegExp(`^/${locale}/tour/`))
  }
})
