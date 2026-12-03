import { expect, request, test, type APIRequestContext, type Locator, type Page } from '@playwright/test'
import type { Page as PayloadPage, WingsGroupEcosystemBlock } from '../../src/payload-types'
import { login } from '../helpers/login'
import { readUs087Fixture, readUs087History } from '../../scripts/us087-acceptance-rehearsal'

const baselineURL = 'https://wingsplus.example.invalid/us087'
const publicOrigin = 'http://wingsgroup.local:3192'
test.use({
  actionTimeout: 20_000,
  launchOptions: { channel: 'chrome', args: ['--host-resolver-rules=MAP wingsgroup.local 127.0.0.1', '--no-proxy-server'] },
})
const baselineLabel = 'US087 WingsPlus website'
const editedURL = 'https://wingsplus.example.invalid/us087-editor-saved'
const editedLabel = 'US087 saved without evidence'
const removedFields = [
  'owner',
  'httpEvidence',
  'canonicalEvidence',
  'trackingEvidence',
  'ownerApprovalEvidence',
] as const

type Fixture = ReturnType<typeof readUs087Fixture>
type Version = { id: number; parent: number | { id: number }; version: PayloadPage }

function ecosystem(document: PayloadPage) {
  const blocks = document.layout.filter((block) => block.blockType === 'wingsGroupEcosystem')
  expect(blocks, 'Fixture must contain exactly one ecosystem block').toHaveLength(1)
  return blocks[0] as WingsGroupEcosystemBlock
}

function wingsPlus(document: PayloadPage) {
  const profiles = ecosystem(document).profiles.filter(
    (profile) => profile.brandKey === 'wingsplus',
  )
  expect(profiles).toHaveLength(1)
  return profiles[0]
}

function expectCTA(document: PayloadPage, url: string, label: string) {
  const profile = wingsPlus(document)
  expect(profile.cta).toMatchObject({ label, state: 'approved-deep-link', url })
  for (const field of removedFields) {
    expect(profile.cta, `Removed field leaked into API data: ${field}`).not.toHaveProperty(field)
  }
}

async function readPage(request: APIRequestContext, fixture: Fixture) {
  const response = await request.get(`/api/pages/${fixture.pageID}?locale=vi&depth=0&draft=true`)
  expect(response.status(), await response.text()).toBe(200)
  return (await response.json()) as PayloadPage
}

async function readVersion(request: APIRequestContext, fixture: Fixture, id: string) {
  const response = await request.get(`/api/pages/versions/${id}?locale=vi&depth=0`)
  expect(response.status(), await response.text()).toBe(200)
  const version = (await response.json()) as Version
  const parentID = typeof version.parent === 'object' ? version.parent.id : version.parent
  expect(String(parentID), 'Version belongs to another page').toBe(fixture.pageID)
  return version
}

async function expandRow(row: Locator) {
  await expect(row).toBeVisible()
  const toggle = row.locator(
    ':scope > .collapsible > .collapsible__toggle-wrap > .collapsible__toggle--collapsed',
  )
  // Payload remembers each editor's collapse preference across reloads.
  if (await toggle.count()) {
    await toggle.click()
  }
}

async function openCTAEditor(page: Page, fixture: Fixture, document: PayloadPage) {
  await page.goto(`${fixture.origin}/admin/collections/pages/${fixture.pageID}?locale=vi`)
  await page.locator('button.tabs-field__tab-button').filter({ hasText: /^(Nội dung|Content)$/ }).click()
  const blockIndex = document.layout.findIndex((block) => block.blockType === 'wingsGroupEcosystem')
  const blockRow = page.locator(`#layout-row-${blockIndex}`)
  await expandRow(blockRow)
  const profiles = ecosystem(document).profiles
  // Expand every CTA row so absence checks cover actual mounted editor controls.
  for (let profileIndex = 0; profileIndex < profiles.length; profileIndex += 1) {
    const row = page.locator(`#layout-${blockIndex}-profiles-row-${profileIndex}`)
    await expandRow(row)
    // Payload mounts nested group controls only after their viewport is reached.
    await row.locator(`[id$="__cta"]`).scrollIntoViewIfNeeded()
    await expect(row.getByRole('textbox', { name: 'URL HTTPS', exact: true })).toBeVisible()
  }
  const profileIndex = profiles.findIndex((profile) => profile.brandKey === 'wingsplus')
  const prefix = `#field-layout__${blockIndex}__profiles__${profileIndex}__cta__`
  const url = page.locator(`${prefix}url`)
  const label = page.locator(`${prefix}label`)
  await page.locator(`#field-layout__${blockIndex}__profiles__${profileIndex}__cta`).scrollIntoViewIfNeeded()
  await expect(url).toBeVisible()
  await expect(label).toBeVisible()
  for (const field of removedFields) {
    await expect(blockRow.locator(`[id$="__cta__${field}"]`)).toHaveCount(0)
  }
  for (const fieldLabel of [
    'Owner',
    'HTTP 200 evidence',
    'Canonical evidence',
    'Tracking evidence',
    'Owner approval evidence',
  ]) {
    await expect(blockRow.getByText(fieldLabel, { exact: true })).toHaveCount(0)
  }
  return { label, url }
}

async function expectPublicCTA(page: Page, fixture: Fixture) {
  await page.goto(`${publicOrigin}${fixture.publicPath}`)
  await page.locator('[data-od-id="unified-brand-wingsplus"]').click()
  const panel = page.getByRole('tabpanel')
  const websiteLink = panel.locator('a[data-cta-state="approved-deep-link"]')
  await expect(websiteLink).toHaveText(baselineLabel)
  await expect(websiteLink).toHaveAttribute('href', baselineURL)
  await expect(websiteLink).toHaveAttribute('rel', 'noopener noreferrer')
  await page.locator('[data-od-id="unified-brand-wingsgo"]').click()
  const fallback = panel.locator('a[data-cta-state="contact-fallback"]')
  await expect(fallback).toBeVisible()
  await expect(fallback).toHaveAttribute('href', '/lien-he#contact-form')
  await expect(fallback).toContainText('Trao đổi với chuyên viên')
}

test('US087 editor save/read, strict HTTPS, public CTA and version history', async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  test.setTimeout(180_000)
  const fixture = readUs087Fixture()
  expect(baseURL).toBe(fixture.origin)
  const beforeHistory = await readUs087History(fixture)
  await context.route('**/*', async (route) => {
    const target = new URL(route.request().url())
    if (![fixture.origin, publicOrigin].includes(target.origin) || target.pathname.startsWith('/api/form-submissions')) {
      await route.abort('blockedbyclient')
      return
    }
    await route.continue()
  })
  await login({ page, serverURL: fixture.origin, user: fixture })
  const identity = await page.request.get('/api/users/me')
  expect(identity.status()).toBe(200)
  const { user } = await identity.json()
  expect(user.email).toBe(fixture.email)
  expect(user.role).toBe('editor')

  const original = await readPage(page.request, fixture)
  expect(original.title).toBe('US087 acceptance fixture')
  const siteID = typeof original.site === 'object' ? original.site.id : original.site
  const siteResponse = await page.request.get(`/api/sites/${siteID}?depth=0`)
  expect(siteResponse.status()).toBe(200)
  expect((await siteResponse.json()).code).toBe('wings-group')
  expect(
    user.sites.map((site: number | { id: number }) => (typeof site === 'object' ? site.id : site)),
  ).toContain(siteID)
  expectCTA(original, baselineURL, baselineLabel)
  const baseline = await readVersion(page.request, fixture, fixture.versionID)
  expect(baseline.version._status).toBe('draft')
  expectCTA(baseline.version, baselineURL, baselineLabel)
  expect(
    ecosystem(baseline.version).profiles.find((profile) => profile.brandKey === 'wingsgo')?.cta,
  ).toMatchObject({ state: 'contact-fallback', contactPath: '/lien-he#contact-form' })

  await expectPublicCTA(page, fixture)
  let controls = await openCTAEditor(page, fixture, original)
  await expect(controls.url).toHaveValue(baselineURL)
  await expect(controls.label).toHaveValue(baselineLabel)
  const saveResponse = page.waitForResponse((response) => {
    const url = new URL(response.url())
    const submitted = response.request().postData() || ''
    return (
      url.pathname === `/api/pages/${fixture.pageID}` &&
      response.request().method() === 'PATCH' &&
      url.searchParams.get('draft') === 'true' &&
      url.searchParams.get('autosave') === 'true' &&
      submitted.includes(editedURL) && submitted.includes(editedLabel)
    )
  })
  // This CMS uses autosave and hides the manual draft button.
  await controls.url.fill(editedURL)
  await controls.label.fill(editedLabel)
  await controls.label.press('Tab')
  const saved = await saveResponse
  expect(saved.status(), await saved.text()).toBe(200)
  await expect
    .poll(async () => wingsPlus(await readPage(page.request, fixture)).cta.url)
    .toBe(editedURL)
  const edited = await readPage(page.request, fixture)
  expectCTA(edited, editedURL, editedLabel)
  controls = await openCTAEditor(page, fixture, edited)
  await expect(controls.url).toHaveValue(editedURL)
  await expect(controls.label).toHaveValue(editedLabel)
  await testInfo.attach('editor-after-save', {
    body: await page.screenshot(),
    contentType: 'image/png',
  })
  await page.goto(`${fixture.origin}${fixture.publicPath}`)

  const versionsResponse = await page.request.get(
    `/api/pages/versions?where[parent][equals]=${fixture.pageID}&locale=vi&depth=0&limit=50&sort=-updatedAt`,
  )
  expect(versionsResponse.status(), await versionsResponse.text()).toBe(200)
  const versions = (await versionsResponse.json()).docs as Version[]
  const savedVersions = versions.filter(
    (version) =>
      wingsPlus(version.version).cta.url === editedURL &&
      wingsPlus(version.version).cta.label === editedLabel,
  )
  expect(savedVersions.length, 'Browser save did not create a persistent version').toBeGreaterThan(
    0,
  )
  const savedVersionID = String(savedVersions[0].id)
  expect(savedVersionID).not.toBe(fixture.versionID)

  // Draft saves intentionally skip Payload validation; exercise the full-validation boundary explicitly.
  const invalidURLs = [
    'http://wingsplus.example.invalid/us087',
    'https://user:secret@wingsplus.example.invalid/us087',
    'https://wingsplus.example.invalid/unsafe\npath',
    'https://wingsplus.example.invalid/unsafe\u0000path',
    'https://wingsplus.example.invalid/unsafe\u007fpath',
    'https://wingsplus.example.invalid\\unsafe',
  ]
  for (const invalidURL of invalidURLs) {
    await test.step(`Reject ${JSON.stringify(invalidURL)} without changing saved CTA`, async () => {
      const layout = structuredClone(edited.layout)
      const candidate = { ...edited, layout }
      wingsPlus(candidate).cta.url = invalidURL
      const response = await page.request.patch(
        `/api/pages/${fixture.pageID}?locale=vi&depth=0&draft=false`,
        {
          data: { _status: 'draft', layout },
        },
      )
      expect(response.status(), await response.text()).toBe(400)
      expect(await response.text()).toContain('Đường dẫn phải là URL HTTPS hợp lệ')
      expectCTA(await readPage(page.request, fixture), editedURL, editedLabel)
    })
  }
  expect(await readUs087History(fixture)).toEqual(beforeHistory)
  expect((await readVersion(page.request, fixture, fixture.versionID)).version).toEqual(
    baseline.version,
  )

  // Restoring this version also restores protected publication metadata; use its existing owner role.
  const restorer = await request.newContext({ baseURL: fixture.origin })
  try {
    const authenticated = await restorer.post('/api/users/login', {
      data: { email: 'us087-restorer@example.invalid', password: 'local-us087-restore-only' },
    })
    expect(authenticated.status()).toBe(200)
    expect((await authenticated.json()).user.role).toBe('super-admin')
    const restored = await restorer.post(
      `/api/pages/versions/${fixture.versionID}?locale=vi&depth=0&draft=true`,
    )
    expect(restored.status(), await restored.text()).toBe(200)
  } finally {
    await restorer.dispose()
  }
  const restoredPage = await readPage(page.request, fixture)
  expectCTA(restoredPage, baselineURL, baselineLabel)
  expect(restoredPage._status).toBe('draft')
  controls = await openCTAEditor(page, fixture, restoredPage)
  await expect(controls.url).toHaveValue(baselineURL)
  await expect(controls.label).toHaveValue(baselineLabel)
  await testInfo.attach('editor-after-version-restore', {
    body: await page.screenshot(),
    contentType: 'image/png',
  })
  const restoredHistory = await readUs087History(fixture)
  expect(restoredHistory).toEqual(beforeHistory)
  expect((await readVersion(page.request, fixture, fixture.versionID)).version).toEqual(
    baseline.version,
  )
  expectCTA(
    (await readVersion(page.request, fixture, savedVersionID)).version,
    editedURL,
    editedLabel,
  )
  await expectPublicCTA(page, fixture)
  await testInfo.attach('public-contact-fallback', {
    body: await page.screenshot(),
    contentType: 'image/png',
  })
  const evidence = {
    checkedAt: new Date().toISOString(),
    databaseEngine: fixture.engine,
    pageID: fixture.pageID,
    baselineVersionID: fixture.versionID,
    savedVersionID,
    invalidURLsRejected: invalidURLs.length,
    beforeHistory,
    afterHistory: restoredHistory,
  }
  await testInfo.attach('us087-version-history', {
    body: JSON.stringify(evidence, null, 2),
    contentType: 'application/json',
  })
  console.log(`[US087] PASS ${JSON.stringify(evidence)}`)
})
