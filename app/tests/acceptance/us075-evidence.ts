import { writeFile } from 'node:fs/promises'
import { test, type Page } from '@playwright/test'

export function registerUs075FailureEvidence() {
  const observations = new WeakMap<Page, Array<Record<string, unknown>>>()
  test.beforeEach(async ({ page }) => {
    const events: Array<Record<string, unknown>> = []
    observations.set(page, events)
    page.on('pageerror', (error) => events.push({ at: new Date().toISOString(), kind: 'pageerror', message: error.message }))
    page.on('requestfailed', (request) => events.push({
      at: new Date().toISOString(), kind: 'requestfailed', method: request.method(),
      path: new URL(request.url()).pathname, error: request.failure()?.errorText,
    }))
    page.on('response', (response) => {
      const url = new URL(response.url())
      if (response.status() >= 400 && ['localhost', 'wingsgo.local', 'wingside.local', 'wingsgo.vn', 'wingside.vn', 'wingsgroup.vn'].includes(url.hostname)) {
        events.push({ at: new Date().toISOString(), kind: 'response', host: url.hostname, path: url.pathname, status: response.status() })
      }
    })
  })
  test.afterEach(async ({ page }, testInfo) => {
    const path = testInfo.outputPath('browser-events.json')
    await writeFile(path, JSON.stringify(observations.get(page) || [], null, 2))
    await testInfo.attach('browser-errors-and-failed-requests', { path, contentType: 'application/json' })
    if (testInfo.status !== testInfo.expectedStatus && !page.isClosed()) {
      await page.screenshot({ path: testInfo.outputPath('failure.png'), fullPage: true }).catch(() => undefined)
    }
  })
}
