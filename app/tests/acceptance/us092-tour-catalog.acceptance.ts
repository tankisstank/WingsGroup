import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { expect as baseExpect, test, type Page } from '@playwright/test'
import { WINGSGO_CATALOG_COPY } from '../../src/tours/wingsGoCatalogCopy'
import { login } from '../helpers/login'

let fixture: {
  curationID: number
  productIDs: number[]
  dates: string[]
}
const origin = 'http://wingsgo.local:3192'
const expect = baseExpect.configure({ timeout: 30_000 })
test.beforeAll(() => {
  assert.equal(process.env.PLAYWRIGHT_BASE_URL, 'http://localhost:3192')
  assert.equal(process.env.US092_DISPOSABLE_DATABASE, 'true')
  const database = new URL(process.env.DATABASE_URL!)
  assert.equal(database.protocol, 'postgresql:')
  assert.equal(database.hostname, '127.0.0.1')
  assert.equal(database.port, '5592')
  assert.equal(database.username, 'e2e')
  assert.equal(database.password, 'e2e')
  assert.equal(database.pathname, '/wings_us092_us087_test')
  assert(!database.search && !database.hash)
  assert.equal(process.env.PAYLOAD_DB_PUSH, 'false')
  assert.notEqual(process.env.PAYLOAD_DROP_DATABASE, 'true')
  assert(!process.env.E09_PREVIEW_STORE_URL && !process.env.E09_PREVIEW_STORE_TOKEN)
  fixture = JSON.parse(readFileSync(new URL('../../artifacts/us092-fixtures.json', import.meta.url), 'utf8'))
  assert.equal(fixture.productIDs.length, 14)
  assert.equal(new Set(fixture.productIDs).size, 14)
})
test.use({
  actionTimeout: 20_000,
  navigationTimeout: 90_000,
  launchOptions: {
    channel: 'chrome',
    args: ['--host-resolver-rules=MAP wingsgo.local 127.0.0.1', '--no-proxy-server'],
  },
})

test.beforeEach(async ({ page }) => {
  // Disposable seed contains media records without binaries; supply a real repository image in browser fixtures.
  await page.route('**/media/**', (route) => route.fulfill({
    contentType: 'image/jpeg',
    body: readFileSync(new URL('../../public/wingsside-hifi/halong.jpg', import.meta.url)),
  }))
})

async function catalogLinks(page: Page) {
  return page.locator('section[aria-labelledby="wingsgo-all-tours"] article a')
    .evaluateAll((links) => links.map((link) => new URL((link as HTMLAnchorElement).href).pathname))
}

for (const locale of ['vi', 'en'] as const) {
  for (const width of [1440, 390]) {
    test(`${locale} ${width}: catalog, filters, pagination, keyboard and reduced motion`, async ({ page }, info) => {
      test.setTimeout(240_000)
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.setViewportSize({ width, height: 1000 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const path = locale === 'en' ? '/en/tour' : '/tour'
      const copy = WINGSGO_CATALOG_COPY[locale]
      const title = (index: number) => locale === 'en' ? `Acceptance journey ${index}` : `Hành trình kiểm thử ${index}`
      await page.goto(`${origin}${path}`)
      await expect(page.locator('body')).toHaveAttribute('data-site-code', 'wings-go')
      await expect(page.locator('a[href$="/tour/us092-acceptance-1"]').first()).toContainText(title(1))
      const featured = page.locator('section[aria-labelledby="wingsgo-featured-tours"]')
      await expect(featured.locator('article')).toHaveCount(3)
      for (const index of [4, 5, 6]) {
        await expect(featured.getByRole('heading', { name: title(index), exact: true })).toBeVisible()
      }
      expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true)
      const heroTile = page.locator('.wingsgo-hero-mosaic__tile').first()
      await expect.poll(() => heroTile.locator('img').first().evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
      await heroTile.hover()
      const motion = await heroTile.locator('img').first().evaluate((image) => ({
        transition: getComputedStyle(image).transitionDuration,
        transform: getComputedStyle(image).transform,
      }))
      expect(motion.transform).toBe('none')
      // The global accessibility rule uses 0.01ms rather than zero to retain transition events.
      expect(motion.transition.split(',').every((duration) => Number.parseFloat(duration) <= 0.00001)).toBe(true)
      const rainbow = page.locator('.hot-rainbow-card').first()
      if (await rainbow.count()) {
        expect(await rainbow.evaluate((card) => getComputedStyle(card, '::before').animationName)).toBe('none')
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await info.attach('initial-catalog', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })

      // The unfeatured eight records cross the six-record pagination boundary.
      await page.getByRole('heading', { name: copy.catalogTitle, exact: true }).scrollIntoViewIfNeeded()
      await page.locator('section[aria-labelledby="wingsgo-all-tours"] article').last().scrollIntoViewIfNeeded()
      await expect.poll(async () => (await catalogLinks(page)).length).toBe(8)
      const links = await catalogLinks(page)
      expect(new Set(links).size).toBe(8)
      expect(links.every((link) => ![1, 2, 3, 4, 5, 6].some((id) => link.endsWith(`us092-acceptance-${id}`)))).toBe(true)
      await expect(page.getByText(copy.allLoaded, { exact: true })).toBeVisible()

      const filters = page.getByRole('group', { name: copy.filtersAriaLabel, exact: true })
      const market = filters.getByRole('button', { name: copy.marketKorea, exact: true })
      await market.focus()
      await expect(market).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL(/market=korea/)
      await expect(market).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('section[aria-labelledby="wingsgo-all-tours"] article')).toHaveCount(5)
      expect((await catalogLinks(page)).every((link) => [1, 4, 7, 10, 13].some((id) => link.endsWith(`us092-acceptance-${id}`)))).toBe(true)
      await expect(featured).toHaveCount(0)
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${path}$`))

      await filters.getByRole('button', { name: copy.clearAllFilters, exact: true }).click()
      await expect(page).toHaveURL(`${origin}${path}`)
      for (const [season, label, months] of [
        ['spring', copy.seasonSpring, ['03', '04', '05']],
        ['summer', copy.seasonSummer, ['06', '07', '08']],
        ['autumn', copy.seasonAutumn, ['09', '10', '11']],
        ['winter', copy.seasonWinter, ['12', '01', '02']],
      ] as const) {
        await filters.getByRole('button', { name: label, exact: true }).click()
        await expect(page).toHaveURL(new RegExp(`season=${season}`))
        const expected = fixture.dates.flatMap((date, index) => months.some((month) => date.endsWith(`-${month}`)) ? [index + 1] : [])
        await expect.poll(async () => (await catalogLinks(page)).length).toBe(expected.length)
        expect((await catalogLinks(page)).every((link) => expected.some((id) => link.endsWith(`us092-acceptance-${id}`)))).toBe(true)
        await filters.getByRole('button', { name: copy.allSeasons, exact: true }).click()
        await expect(page).toHaveURL(`${origin}${path}`)
      }

      await filters.getByRole('combobox', { name: copy.quickSearchMonthLabel, exact: true }).selectOption(fixture.dates[0])
      await expect(page).toHaveURL(new RegExp(`departureMonth=${fixture.dates[0]}`))
      await expect.poll(async () => (await catalogLinks(page)).length).toBe(2)
      await filters.getByRole('button', { name: copy.clearAllFilters, exact: true }).click()
      await expect(page).toHaveURL(`${origin}${path}`)

      await filters.getByRole('spinbutton', { name: copy.filterDurationMin, exact: true }).fill('6')
      await filters.getByRole('spinbutton', { name: copy.filterDurationMin, exact: true }).press('Enter')
      await expect(page.getByText(copy.emptyFiltered, { exact: true })).toBeVisible()
      await page.getByRole('button', { name: copy.clearFilters, exact: true }).click()
      await expect(page).toHaveURL(`${origin}${path}`)
      await filters.getByRole('spinbutton', { name: copy.filterPriceMax, exact: true }).fill('1')
      await filters.getByRole('spinbutton', { name: copy.filterPriceMax, exact: true }).press('Enter')
      await expect(page.getByText(copy.emptyBudgetExplanation, { exact: true })).toBeVisible()
      await page.getByRole('button', { name: copy.removeBudgetFilter, exact: true }).click()
      await expect(page).toHaveURL(`${origin}${path}`)
      await expect(featured.locator('article')).toHaveCount(3)

      const quickSearch = page.getByRole('form', { name: copy.quickSearchTitle, exact: true })
      await quickSearch.getByRole('combobox', { name: copy.quickSearchMarketLabel, exact: true }).selectOption('japan')
      await quickSearch.getByRole('button', { name: copy.quickSearchSubmit, exact: true }).click()
      await expect(page).toHaveURL(/market=japan/)
      await filters.getByRole('button', { name: copy.seasonWinter, exact: true }).click()
      await expect(page).toHaveURL(/season=winter/)
      expect(new URL(page.url()).searchParams.get('market')).toBe('japan')
      await expect.poll(async () => (await catalogLinks(page)).length).toBe(2)
      await info.attach('filtered-catalog', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
      expect(errors).toEqual([])
    })
  }
}

test('CMS simulator reorder updates before save and public hero after save', async ({ page }, info) => {
  test.setTimeout(240_000)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await login({ page, serverURL: 'http://localhost:3192', user: { email: 'us092-editor@example.invalid', password: 'local-us092-acceptance-only' } })
  const curationURL = `http://localhost:3192/admin/collections/tour-curations/${fixture.curationID}?locale=vi`
  const read = await page.request.get(`/api/tour-curations/${fixture.curationID}?depth=0`)
  expect(read.status()).toBe(200)
  const original = (await read.json()).featuredTours
  expect(original).toEqual(fixture.productIDs.slice(0, 6))
  try {
    await page.goto(curationURL)
    const simulator = page.getByTestId('live-simulator-panel')
    await expect(simulator).toHaveAttribute('aria-busy', 'false')
    await expect(simulator.locator('[data-slot="1"]')).toContainText('Hành trình kiểm thử 1')
    await expect(simulator.locator('[data-slot="4"]')).toContainText('Hành trình kiểm thử 4')
    const fourth = page.getByTestId(`curation-card-${fixture.productIDs[3]}`)
    const handle = fourth.getByRole('button', { name: /Kéo thả đổi vị trí/ })
    await handle.focus()
    await handle.press('Space')
    await handle.press('ArrowUp')
    await handle.press('Space')
    await expect(simulator.locator('[data-slot="3"]')).toContainText('Hành trình kiểm thử 4')
    await expect(simulator.locator('[data-slot="4"]')).toContainText('Hành trình kiểm thử 3')
    // Unsaved simulator changes must not mutate the public curation.
    const unsaved = await page.request.get(`/api/tour-curations/${fixture.curationID}?depth=0`)
    expect((await unsaved.json()).featuredTours).toEqual(original)
    for (const mode of ['mobile 390px', 'tablet 768px', 'desktop 1440px']) {
      await simulator.getByRole('button', { name: mode, exact: true }).click()
      await expect(simulator.getByRole('button', { name: mode, exact: true })).toHaveAttribute('aria-pressed', 'true')
      await info.attach(mode, { body: await simulator.screenshot(), contentType: 'image/png' })
    }
    const savedResponse = page.waitForResponse((response) => response.request().method() === 'PATCH' && new URL(response.url()).pathname === `/api/tour-curations/${fixture.curationID}`)
    await page.locator('button#action-save').click()
    expect((await savedResponse).status()).toBe(200)
    await page.goto(`${origin}/tour`)
    const hero = page.locator('[data-wingsgo-hero-mosaic="true"]')
    await expect(hero.locator('a')).toHaveCount(3)
    expect(await hero.locator('a').evaluateAll((links) => links.map((link) => new URL((link as HTMLAnchorElement).href).pathname)))
      .toEqual([1, 2, 4].map((id) => `/tour/us092-acceptance-${id}`))
    const featured = page.locator('section[aria-labelledby="wingsgo-featured-tours"]')
    await expect(featured.getByRole('heading', { name: 'Hành trình kiểm thử 3', exact: true })).toBeVisible()
    await expect(featured.getByRole('heading', { name: 'Hành trình kiểm thử 4', exact: true })).toHaveCount(0)
    expect(await featured.locator('article a').evaluateAll((links) => links.map((link) => new URL((link as HTMLAnchorElement).href).pathname)))
      .toEqual([3, 5, 6].map((id) => `/tour/us092-acceptance-${id}`))
    await page.goto(curationURL.replace('locale=vi', 'locale=en'))
    await expect(simulator).toHaveAttribute('aria-busy', 'false')
    await expect(simulator.getByTestId('simulator-viewport')).toHaveAttribute('lang', 'en')
    await expect(simulator.locator('[data-slot="1"]')).toContainText('Acceptance journey 1')
    await expect(simulator.locator('[data-slot="3"]')).toContainText('Acceptance journey 4')
    await info.attach('simulator-en', { body: await simulator.screenshot(), contentType: 'image/png' })
  } finally {
    const restored = await page.request.patch(`http://localhost:3192/api/tour-curations/${fixture.curationID}`, { data: { featuredTours: original } })
    expect(restored.status(), await restored.text()).toBe(200)
  }
})

test('CMS sparse simulator geometry at desktop and mobile', async ({ page }, info) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 1600, height: 1000 })
  await login({ page, serverURL: 'http://localhost:3192', user: {
    email: 'us092-editor@example.invalid', password: 'local-us092-acceptance-only',
  } })
  let inventoryCount = 1
  // Limit only browser GET inventory responses; no database or saved curation changes.
  await page.route('**/api/tour-products?*', async (route) => {
    const response = await route.fetch()
    const data = await response.json()
    const ids = fixture.productIDs.slice(0, inventoryCount)
    const docs = data.docs.filter((product: { id: number }) => ids.includes(product.id))
    await route.fulfill({ response, json: { ...data, docs, totalDocs: docs.length, hasNextPage: false } })
  })
  for (const count of [1, 2]) {
    inventoryCount = count
    await page.goto(`http://localhost:3192/admin/collections/tour-curations/${fixture.curationID}?locale=vi`)
    const simulator = page.getByTestId('live-simulator-panel')
    await expect(simulator).toHaveAttribute('aria-busy', 'false')
    const hero = simulator.locator('.sim-public-hero')
    await expect(hero.locator('article')).toHaveCount(count)
    for (const mode of ['desktop 1440px', 'mobile 390px']) {
      await simulator.getByRole('button', { name: mode, exact: true }).click()
      const geometry = await hero.evaluate((element) => {
        const bounds = element.getBoundingClientRect()
        return {
          width: bounds.width,
          scale: bounds.width / (element as HTMLElement).offsetWidth,
          cards: Array.from(element.querySelectorAll('article')).map((card) => {
            const rectangle = card.getBoundingClientRect()
            return { x: rectangle.x - bounds.x, y: rectangle.y - bounds.y, width: rectangle.width, height: rectangle.height }
          }),
        }
      })
      expect(geometry.cards.every((card) => card.width / geometry.scale > 100 && card.height / geometry.scale >= 149)).toBe(true)
      const frame = await simulator.getByTestId('simulator-viewport').boundingBox()
      const panel = await simulator.boundingBox()
      expect(frame && panel && frame.width <= panel.width).toBe(true)
      if (count === 1 || mode.startsWith('mobile')) {
        expect(Math.abs(geometry.cards[0].width - geometry.width)).toBeLessThan(2)
      }
      if (count === 2) {
        const [main, side] = geometry.cards
        if (mode.startsWith('desktop')) {
          expect(side.x).toBeGreaterThan(main.x + main.width)
          expect(Math.abs(main.height - side.height)).toBeLessThan(2)
        } else {
          expect(side.y).toBeGreaterThan(main.y + main.height)
        }
      }
      await simulator.screenshot({ path: info.outputPath(`sparse-${count}-${mode.split(' ')[0]}.png`) })
      console.log(`[US092 sparse] ${count} ${mode} ${JSON.stringify(geometry)}`)
    }
  }
})
