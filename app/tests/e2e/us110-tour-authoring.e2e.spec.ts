import { expect, test, type Browser, type BrowserContext, type Page, type TestInfo } from '@playwright/test'
import { writeFile } from 'node:fs/promises'

import {
  assertUS110Isolation,
  createUS110Fixtures,
  readUS110Pair,
  selfCheckUS110Isolation,
  us110TourInput,
  type US110Fixtures,
} from '../helpers/us110Fixtures'

const enabled = process.env.US110_E2E_ISOLATED === 'true'
if (enabled) assertUS110Isolation()

test('US110 isolation guard rejects shared targets without connecting', () => {
  selfCheckUS110Isolation()
})

test.describe('US110 isolated PostgreSQL editor acceptance', () => {
  test.describe.configure({ mode: 'serial', retries: 0, timeout: 120_000 })
  test.use({ actionTimeout: 45_000, navigationTimeout: 90_000 })
  test.skip(!enabled, 'Requires a fresh migrated us110_e2e_<hex> database and explicit US110 isolation settings')

  let fixture: US110Fixtures
  let editorContext: BrowserContext
  let editorPage: Page
  let errors: string[]

  const editTour = (id: number) => `${fixture.baseURL}/admin/collections/tour-products/${id}?locale=en`
  const publicTour = (slug: string) => `${fixture.baseURL}/wing-side/tour/${slug}`
  const wrapper = () => editorPage.locator('#field-wrapperPage').first()
  const publishButton = () => editorPage.getByRole('button', { name: 'Xuất bản tour và trang', exact: true })
  const drawer = () => editorPage.locator('.drawer--is-open').last()

  async function localOnly(context: BrowserContext) {
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (url.origin === fixture.baseURL || url.protocol === 'data:') await route.continue()
      else await route.abort('blockedbyclient')
    })
  }

  async function assertPublic(browser: Browser, slug: string, title: string) {
    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } })
    await localOnly(guest)
    try {
      const page = await guest.newPage()
      const response = await page.goto(publicTour(slug))
      expect(response?.status()).toBe(200)
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
      await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible()
      await expect(page.getByRole('heading', { name: us110TourInput(slug).dayTitle, exact: true })).toBeVisible()
      await expect(page.getByText(us110TourInput(slug).daySummary, { exact: true }).filter({ visible: true }).first()).toBeVisible()
      expect((await guest.cookies()).some((cookie) => cookie.name.includes('payload-token'))).toBe(false)
    } finally {
      await guest.close()
    }
  }

  async function fillNewTour(slug: string) {
    const input = us110TourInput(slug)
    await editorPage.goto(`${fixture.baseURL}/admin/collections/tour-products/create?locale=en`)
    await editorPage.getByLabel('Site', { exact: true }).selectOption(String(fixture.site.id))
    await editorPage.locator('#field-title').fill(input.title)
    await editorPage.getByLabel('Đường dẫn tour', { exact: false }).fill(slug)
    await editorPage.locator('#field-market input').click()
    await editorPage.getByRole('option', { name: 'Việt Nam', exact: true }).click()
    await editorPage.locator('#field-durationDays').fill('1')
    await editorPage.locator('#field-durationNights').fill('0')
    await editorPage.getByRole('button', { name: 'Tổng quan', exact: true }).click()
    await editorPage.locator('#field-summary').fill(input.summary)
    await editorPage.getByRole('button', { name: 'Lịch trình', exact: true }).click()
    const itinerary = editorPage.locator('.tour-itinerary-days')
    await itinerary.locator('.array-field__add-row').click()
    await itinerary.getByLabel('Ngày số', { exact: false }).fill('1')
    await itinerary.getByLabel('Tiêu đề', { exact: false }).fill(input.dayTitle)
    await itinerary.getByLabel('Mô tả tóm tắt (Teaser / Fallback)', { exact: false }).fill(input.daySummary)
    await expect(editorPage).toHaveURL(/\/create\?locale=en/)
    return input
  }

  async function openDrawer(title: string, slug: string) {
    await editorPage.getByRole('button', { name: 'Tạo trang cho tour này', exact: true }).click()
    await expect(drawer()).toBeVisible()
    await expect(drawer().getByLabel('Tiêu đề trang')).toHaveValue(title)
    await expect(drawer().locator('#wing-side-page-slug')).toHaveValue(slug)
    const pathname = drawer().getByLabel('URL đầy đủ', { exact: true })
    await expect(pathname).toHaveValue(`https://${fixture.site.primaryDomain}/tour/${slug}`)
    expect(await pathname.evaluate((element) => {
      const input = element as HTMLInputElement
      return input.readOnly || input.disabled
    })).toBe(true)
  }

  async function saveDrawer() {
    const saved = editorPage.waitForResponse((response) =>
      new URL(response.url()).pathname === '/api/pages' && response.request().method() === 'POST',
    )
    await drawer().getByRole('button', { name: 'Lưu nháp trang', exact: true }).click()
    const response = await saved
    expect(response.ok()).toBe(true)
    expect(new URL(response.url()).searchParams.get('locale')).toBe('en')
    const { doc } = await response.json()
    await expect(editorPage.locator('.drawer--is-open')).toHaveCount(0)
    await expect(wrapper()).toContainText(`(#${doc.id})`)
    const page = await fixture.payload.findByID({
      collection: 'pages', id: doc.id, draft: true, locale: 'en', fallbackLocale: false, depth: 0,
    })
    expect(page).toMatchObject({
      site: fixture.site.id,
      parentPage: fixture.parent.id,
      layoutPresetKey: 'tour-conversion',
      _status: 'draft',
    })
    expect(page.layout.length).toBeGreaterThan(0)
    return page
  }

  async function publish() {
    await expect(publishButton()).toBeEnabled()
    const completed = editorPage.waitForResponse((response) =>
      new URL(response.url()).pathname.startsWith('/api/wing-side-tour-publication/') &&
      response.request().method() === 'POST',
    )
    await publishButton().click()
    const response = await completed
    expect(response.status(), response.ok() ? undefined : await response.text()).toBe(200)
    expect(new URL(response.url()).searchParams.get('locale')).toBe('en')
    const publicLink = editorPage.getByRole('link', { name: 'Mở trang công khai' })
    await expect(publicLink).toBeVisible()
    const publicURL = new URL((await publicLink.getAttribute('href'))!)
    expect(publicURL.hostname).toBe(fixture.site.primaryDomain)
    expect(publicURL.pathname).toBe('/tour/' + await editorPage.getByLabel('Đường dẫn tour', { exact: false }).inputValue())
  }

  async function saveTourDraft(id: number) {
    const title = await editorPage.locator('#field-title').inputValue()
    const slug = await editorPage.getByLabel('Đường dẫn tour', { exact: false }).inputValue()
    await expect.poll(async () => {
      const { tour } = await readUS110Pair(fixture.payload, id, true)
      return { slug: tour.slug, title: tour.title, status: tour._status }
    }).toEqual({ slug, title, status: 'draft' })
  }

  async function evidence(testInfo: TestInfo, name: string, id: number) {
    const screenshot = testInfo.outputPath(`${name}-form.png`)
    await editorPage.screenshot({ fullPage: true, path: screenshot, timeout: 10_000 })
    await testInfo.attach(`${name}-form`, { path: screenshot, contentType: 'image/png' })
    const records = JSON.stringify(await readUS110Pair(fixture.payload, id), null, 2)
    await writeFile(testInfo.outputPath(`${name}-records.json`), records)
    await testInfo.attach(`${name}-records`, {
      body: records,
      contentType: 'application/json',
    })
  }

  test.beforeAll(async ({}, testInfo) => {
    testInfo.setTimeout(180_000)
    fixture = await createUS110Fixtures()
    await writeFile(testInfo.outputPath('baseline.json'), JSON.stringify(fixture.baseline, null, 2))
    await testInfo.attach('us110-baseline-ids-urls-versions', {
      body: JSON.stringify(fixture.baseline, null, 2),
      contentType: 'application/json',
    })
  })

  test.beforeEach(async ({ browser }) => {
    editorContext = await browser.newContext({ storageState: { cookies: [], origins: [] } })
    await localOnly(editorContext)
    await editorContext.addInitScript(() => {
      window.addEventListener('unhandledrejection', event => {
        const script = event.reason?.target
        if (script instanceof HTMLScriptElement && /^https:\/\/cdn\.jsdelivr\.net\/npm\/monaco-editor@/.test(script.src)) {
          console.warn('Isolated test blocked Monaco CDN', script.src)
          event.preventDefault()
        }
      })
    })
    editorPage = await editorContext.newPage()
    errors = []
    editorPage.on('pageerror', (error) => errors.push(error.stack || error.message))
    const session = await editorPage.request.post(fixture.baseURL + '/api/users/login', { data: fixture.editor })
    expect(session.ok()).toBe(true)
    const me = await editorPage.request.get(`${fixture.baseURL}/api/users/me`)
    expect(me.ok()).toBe(true)
    // A fresh random account proves the browser server uses the fixture DB before editor writes.
    expect((await me.json()).user).toMatchObject({ id: fixture.editorID, role: 'editor', email: fixture.editor.email })
  })

  test.afterEach(async ({}, testInfo) => {
    try {
      if (editorPage && testInfo.status !== testInfo.expectedStatus) {
        await writeFile(testInfo.outputPath('failure-dom.txt'), await editorPage.locator('body').innerText({ timeout: 5000 }))
        await editorPage.screenshot({ fullPage: true, timeout: 10_000, path: testInfo.outputPath('failure.png') })
      }
      await writeFile(testInfo.outputPath('browser-errors.json'), JSON.stringify(errors || [], null, 2))
      await testInfo.attach('us110-browser-errors', { body: JSON.stringify(errors || []), contentType: 'application/json' })
      expect(errors || [], 'uncaught editor browser errors').toEqual([])
    } finally {
      await editorContext?.close()
    }
  })

  test.afterAll(async () => {
    await fixture?.close()
  })

  test('baseline distinguishes missing Page, draft Tour, and legacy wrong pathname', async ({ browser, request }) => {
    for (const key of ['noPage', 'draftPage', 'pageOnlyPublished', 'legacyWrong'] as const) {
      const pair = fixture.pairs[key]
      await expect.poll(async () => {
        const response = await request.get(publicTour(pair.tour.slug), { maxRedirects: 0 })
        return response.status()
      }, { message: key, timeout: 30_000 }).toBe(404)
    }
    expect(fixture.pairs.noPage.page).toBeNull()
    expect(fixture.pairs.pageOnlyPublished.page?._status).toBe('published')
    expect(fixture.pairs.pageOnlyPublished.tour._status).toBe('draft')
    expect(fixture.pairs.legacyWrong.page?._status).toBe('published')
    expect(fixture.pairs.legacyWrong.tour._status).toBe('published')
    expect(fixture.pairs.legacyWrong.page?.pathname).not.toBe(`/tour/${fixture.pairs.legacyWrong.tour.slug}`)
    await assertPublic(browser, fixture.pairs.published.tour.slug, fixture.pairs.published.tour.title)
  })

  test('creates EN tour without an ID, cancels drawer, then publishes both records once', async ({ browser }, testInfo) => {
    const input = await fillNewTour('us110-create-en')
    const fields = editorPage.locator('#field-site, #field-slug, #field-wrapperPage')
    expect(await fields.evaluateAll((nodes) => [...new Set(nodes.map((node) => node.id))])).toEqual([
      'field-site', 'field-slug', 'field-wrapperPage',
    ])
    await expect(editorPage.getByLabel('URL dự kiến', { exact: true })).toHaveValue(new RegExp(`/tour/${input.slug}$`))
    expect((await fixture.payload.count({
      collection: 'tour-products', where: { slug: { equals: input.slug } },
    })).totalDocs).toBe(0)
    const before = await fixture.payload.count({ collection: 'pages' })
    await openDrawer(input.title, input.slug)
    await drawer().getByRole('button', { name: /Đóng|Close|Hủy/, exact: true }).last().click()
    await expect(editorPage.locator('.drawer--is-open')).toHaveCount(0)
    await expect(editorPage.locator('#field-title')).toHaveValue(input.title)
    await expect(editorPage.getByLabel('Đường dẫn tour', { exact: false })).toHaveValue(input.slug)
    expect((await fixture.payload.count({ collection: 'pages' })).totalDocs).toBe(before.totalDocs)
    await openDrawer(input.title, input.slug)
    const createdPage = await saveDrawer()
    await expect(editorPage).toHaveURL(/\/create\?locale=en/)
    await expect(editorPage.locator('#field-title')).toHaveValue(input.title)
    await editorPage.getByRole('button', { name: 'Tổng quan', exact: true }).click()
    await expect(editorPage.locator('#field-summary')).toHaveValue(input.summary)
    await expect(wrapper()).toContainText('Có thay đổi nháp')
    await expect(editorPage.getByRole('link', { name: 'Mở trang công khai' })).toHaveCount(0)
    await publish()
    await expect(editorPage).toHaveURL(/\/tour-products\/\d+\?locale=en/)
    const tourID = Number(new URL(editorPage.url()).pathname.split('/').at(-1))
    const pair = await readUS110Pair(fixture.payload, tourID)
    expect(pair.tour).toMatchObject({ title: input.title, slug: input.slug, wrapperPage: createdPage.id, _status: 'published' })
    expect(pair.page).toMatchObject({ id: createdPage.id, _status: 'published', pathname: `/tour/${input.slug}` })
    expect((await fixture.payload.count({ collection: 'tour-departures', where: { tourProduct: { equals: tourID } } })).totalDocs).toBe(0)
    await assertPublic(browser, input.slug, input.title)
    await evidence(testInfo, 'created-en', tourID)
  })

  test('renames a published tour on the same Page ID and redirects only after publication', async ({ browser, request }, testInfo) => {
    const original = fixture.pairs.published
    const newSlug = 'us110-renamed'
    const newTitle = `${original.tour.title} revised`
    await editorPage.goto(editTour(original.tour.id))
    await editorPage.locator('#field-title').fill(newTitle)
    await editorPage.getByLabel('Đường dẫn tour', { exact: false }).fill(newSlug)
    await editorPage.getByLabel('Đường dẫn tour', { exact: false }).blur()
    await expect(wrapper()).toContainText('URL đang công khai:')
    await expect(editorPage.getByLabel('URL sau khi xuất bản', { exact: true })).toHaveValue(new RegExp(`/tour/${newSlug}$`))
    await saveTourDraft(original.tour.id)
    const liveBefore = await readUS110Pair(fixture.payload, original.tour.id)
    expect(liveBefore.tour).toMatchObject({ slug: original.tour.slug, title: original.tour.title })
    expect(liveBefore.page?.id).toBe(original.page?.id)
    expect((await request.get(publicTour(original.tour.slug), { maxRedirects: 0 })).status()).toBe(200)
    expect((await request.get(publicTour(newSlug), { maxRedirects: 0 })).status()).toBe(404)
    await assertPublic(browser, original.tour.slug, original.tour.title)
    await publish()
    const liveAfter = await readUS110Pair(fixture.payload, original.tour.id)
    expect(liveAfter.tour).toMatchObject({ slug: newSlug, title: newTitle, wrapperPage: original.page?.id })
    expect(liveAfter.page).toMatchObject({ id: original.page?.id, pathname: `/tour/${newSlug}`, _status: 'published' })
    const redirect = await request.get(publicTour(original.tour.slug), { maxRedirects: 0 })
    expect(redirect.status()).toBe(301)
    const destination = new URL(redirect.headers().location, publicTour(original.tour.slug))
    expect(destination.href).toBe(publicTour(newSlug))
    await assertPublic(browser, newSlug, newTitle)
    await evidence(testInfo, 'renamed', original.tour.id)
    await testInfo.attach('us110-redirect', {
      body: JSON.stringify({ from: publicTour(original.tour.slug), status: redirect.status(), to: destination.href }),
      contentType: 'application/json',
    })
  })

  test('keeps invalid draft edits and the previously published pair unchanged', async ({ browser }) => {
    const original = fixture.pairs.legacyCorrect
    await editorPage.goto(editTour(original.tour.id))
    const title = editorPage.locator('#field-title')
    await title.fill('')
    await publishButton().click()
    await expect(title).toHaveValue('')
    await expect(editorPage.locator('.field-type.error').filter({ has: title })).toBeVisible()
    const live = await readUS110Pair(fixture.payload, original.tour.id)
    expect(live.tour).toMatchObject({ title: original.tour.title, summary: original.tour.summary })
    expect(live.page).toMatchObject({ id: original.page?.id, pathname: original.page?.pathname })
    await assertPublic(browser, original.tour.slug, original.tour.title)
  })

  test('offers the existing draft Page for the URL and publishes that Page after explicit selection', async ({ browser }) => {
    const input = await fillNewTour('us110-select-existing')
    const select = wrapper().getByRole('combobox')
    await select.fill(fixture.foreignPage.title)
    await expect(editorPage.getByRole('option', { name: fixture.foreignPage.title, exact: true })).toHaveCount(0)
    await select.press('Escape')
    await wrapper().getByRole('button', { name: 'Tạo trang cho tour này' }).click()
    const reuse = wrapper().getByRole('button', { name: `Dùng trang #${fixture.selectablePage.id}` })
    await expect(reuse).toBeVisible()
    await expect(drawer()).toHaveCount(0)
    await reuse.click()
    await expect(wrapper()).toContainText(`(#${fixture.selectablePage.id})`)
    await publish()
    await expect(editorPage).toHaveURL(/\/tour-products\/\d+\?locale=en/)
    const tourID = Number(new URL(editorPage.url()).pathname.split('/').at(-1))
    expect((await readUS110Pair(fixture.payload, tourID)).page?.id).toBe(fixture.selectablePage.id)
    const parent = await fixture.payload.findByID({ collection: 'pages', id: fixture.parent.id, draft: true })
    expect(parent._status).toBe('draft')
    await assertPublic(browser, input.slug, input.title)
  })

  test('handles a legacy Page taking the URL between opening and saving the drawer', async () => {
    const input = us110TourInput('us110-legacy-page-race')
    const tour = await fixture.payload.create({
      collection: 'tour-products', draft: true, locale: 'en', context: { seed: true, disableRevalidate: true },
      data: {
        site: fixture.site.id, slug: input.slug, title: input.title, summary: input.summary,
        market: 'vietnam', durationDays: 1, durationNights: 0,
        itineraryDays: [{ dayNumber: 1, title: input.dayTitle, summary: input.daySummary }],
      },
    })
    await editorPage.goto(editTour(tour.id))
    await openDrawer(tour.title, tour.slug)
    const page = await fixture.payload.create({
      collection: 'pages', draft: true, locale: 'en', context: { seed: true, disableRevalidate: true },
      data: {
        title: 'Legacy page with the same public URL', slug: 'wings-side-' + tour.slug,
        site: fixture.site.id, parentPage: fixture.parent.id, pathname: '/tour/' + tour.slug,
        _status: 'draft',
      },
    })
    const posted = editorPage.waitForResponse(response => new URL(response.url()).pathname === '/api/pages' && response.request().method() === 'POST')
    await drawer().getByRole('button', { name: 'Lưu nháp trang' }).click()
    expect((await posted).status()).toBe(409)
    const reuse = wrapper().getByRole('button', { name: `Dùng trang #${page.id}` })
    await expect(reuse).toBeVisible()
    await expect(drawer()).toHaveCount(0)
    expect((await readUS110Pair(fixture.payload, tour.id, true)).page).toBeNull()
    await reuse.click()
    await expect(wrapper()).toContainText(`(#${page.id})`)
    await expect.poll(async () => (await readUS110Pair(fixture.payload, tour.id, true)).page?.id).toBe(page.id)
    const matches = await fixture.payload.count({
      collection: 'pages', where: { and: [{ site: { equals: fixture.site.id } }, { pathname: { equals: '/tour/' + tour.slug } }] },
    })
    expect(matches.totalDocs).toBe(1)
  })

  test('shows the published and draft Pages sharing a historical URL without creating another Page', async () => {
    const input = await fillNewTour('us110-historical-overlap')
    const pathname = '/tour/' + input.slug
    // Model the pre-fix records in the disposable fixture before the editor opens the drawer.
    const common = {
      hero: { type: 'none' as const },
      layout: [{ blockType: 'infoStrip' as const, items: [{ label: 'Test itinerary' }] }],
      site: fixture.site.id, parentPage: fixture.parent.id, pathname,
    }
    const published = await fixture.payload.create({
      collection: 'pages', locale: 'en', context: { seed: true, disableRevalidate: true },
      data: { ...common, title: 'Existing public page', slug: 'wings-side-' + input.slug, _status: 'published' },
    })
    const draft = await fixture.payload.create({
      collection: 'pages', draft: true, locale: 'en', context: { seed: true, disableRevalidate: true },
      data: { ...common, title: 'Overlapping draft', slug: input.slug, _status: 'draft' },
    })
    await wrapper().getByRole('button', { name: 'Tạo trang cho tour này' }).click()
    await expect(wrapper()).toContainText('Nhiều trang cùng dùng URL này')
    for (const id of [published.id, draft.id]) {
      await expect(wrapper().getByRole('link', { name: new RegExp('Trang #' + id) }))
        .toHaveAttribute('href', `/admin/collections/pages/${id}?locale=en`)
    }
    await expect(wrapper().getByRole('button', { name: /Dùng trang/ })).toHaveCount(0)
    await expect(drawer()).toHaveCount(0)
    expect((await fixture.payload.count({ collection: 'pages', where: { pathname: { equals: pathname } } })).totalDocs).toBe(2)
  })

  test('saves a tour without a Page as draft and publishes an already linked draft Page', async ({ browser }) => {
    const noPage = fixture.pairs.noPage.tour
    await editorPage.goto(editTour(noPage.id))
    await editorPage.locator('#field-title').fill(`${noPage.title} saved draft`)
    await saveTourDraft(noPage.id)
    const saved = await readUS110Pair(fixture.payload, noPage.id, true)
    expect(saved.tour.title).toBe(`${noPage.title} saved draft`)
    expect(saved.tour._status).toBe('draft')
    expect(saved.page).toBeNull()
    await expect(editorPage.getByRole('link', { name: 'Mở trang công khai' })).toHaveCount(0)
    const linked = fixture.pairs.draftPage
    await editorPage.goto(editTour(linked.tour.id))
    await expect(wrapper()).toContainText(`(#${linked.page?.id})`)
    await publish()
    expect((await readUS110Pair(fixture.payload, linked.tour.id)).page?.id).toBe(linked.page?.id)
    await assertPublic(browser, linked.tour.slug, linked.tour.title)
  })

  test('publishes draft Tour without rewriting its already published Page', async ({ browser }) => {
    const pair = fixture.pairs.pageOnlyPublished
    await editorPage.goto(editTour(pair.tour.id))
    await expect(wrapper()).toContainText('Tour: Bản nháp')
    await publish()
    const after = await readUS110Pair(fixture.payload, pair.tour.id)
    expect(after.tour._status).toBe('published')
    expect(after.page).toMatchObject({ id: pair.page?.id, updatedAt: pair.page?.updatedAt })
    await assertPublic(browser, pair.tour.slug, pair.tour.title)
  })

  test('preserves a correct legacy pathname and explicitly repairs a wrong legacy pathname', async ({ browser }, testInfo) => {
    const correct = fixture.pairs.legacyCorrect
    await editorPage.goto(editTour(correct.tour.id))
    const revisedTitle = `${correct.tour.title} edited`
    await editorPage.locator('#field-title').fill(revisedTitle)
    await publish()
    const unchanged = await readUS110Pair(fixture.payload, correct.tour.id)
    expect(unchanged.page).toMatchObject({ id: correct.page?.id, slug: correct.page?.slug, pathname: correct.page?.pathname })
    await assertPublic(browser, correct.tour.slug, revisedTitle)

    const wrong = fixture.pairs.legacyWrong
    await editorPage.goto(editTour(wrong.tour.id))
    await expect(editorPage.getByLabel('URL của bản trang đang sửa', { exact: true })).toHaveValue(new RegExp(`${wrong.page?.pathname}$`))
    await expect(editorPage.getByLabel('URL sau khi xuất bản', { exact: true })).toHaveValue(new RegExp(`/tour/${wrong.tour.slug}$`))
    await expect(publishButton()).toBeDisabled()
    await editorPage.getByLabel('Đồng bộ đường dẫn khi xuất bản', { exact: true }).check()
    await publish()
    const repaired = await readUS110Pair(fixture.payload, wrong.tour.id)
    expect(repaired.page).toMatchObject({ id: wrong.page?.id, pathname: `/tour/${wrong.tour.slug}`, _status: 'published' })
    await assertPublic(browser, wrong.tour.slug, wrong.tour.title)
    await evidence(testInfo, 'legacy-repaired', wrong.tour.id)
  })

  test('retains orphan drawer drafts and clears incompatible selection when changing site', async () => {
    const input = await fillNewTour('us110-orphan-draft')
    await openDrawer(input.title, input.slug)
    const orphan = await saveDrawer()
    editorPage.once('dialog', (dialog) => dialog.accept())
    await editorPage.goto(editTour(fixture.pairs.noPage.tour.id))
    expect((await fixture.payload.findByID({ collection: 'pages', id: orphan.id, draft: true }))._status).toBe('draft')
    await fillNewTour(input.slug)
    await wrapper().getByRole('combobox').fill(input.title)
    await editorPage.getByRole('option', { name: input.title, exact: true }).click()
    await expect(wrapper()).toContainText(`(#${orphan.id})`)
    await editorPage.getByLabel('Site', { exact: true }).selectOption(String(fixture.otherSite.id))
    await expect(wrapper()).toContainText('Site đã thay đổi')
    await expect(wrapper()).not.toContainText(input.title)
    await expect(publishButton()).toHaveCount(0)
  })

  test('ordinary Pages and WingsGo retain their own editing controls', async () => {
    await editorPage.goto(`${fixture.baseURL}/admin/collections/pages/${fixture.normalPage.id}?locale=en`)
    await expect(editorPage.locator('#field-title')).toHaveValue(fixture.normalPage.title)
    await expect(editorPage.locator('#action-save')).toBeVisible()
    await expect(publishButton()).toHaveCount(0)
    await editorPage.goto(editTour(fixture.wingsGo.tour.id))
    await expect(editorPage.locator('#field-title')).toHaveValue(fixture.wingsGo.tour.title)
    await editorPage.getByRole('button', { name: 'Lịch bay & xuất bản', exact: true }).click()
    await expect(publishButton()).toHaveCount(0)
    await expect(editorPage.getByRole('button', { name: 'Tạo trang cho tour này', exact: true })).toHaveCount(0)
    await expect(editorPage.locator('#action-save')).toBeVisible()
  })
})
