import { expect, test } from '@playwright/test'
import { validateUs075Environment } from '../../scripts/us075-database-guard'
import type { Us075Fixture } from '../../scripts/us075-acceptance-fixtures'
import { baseURL, login } from './us075-browser-helpers'

export function registerUs075SecurityTests(getFixture: () => Us075Fixture) {
  test('preview fails closed for anonymous, cross-site editor, invalid locale and tampered handoff', async ({ page, browser }) => {
    const fixture = getFixture()
    const product = fixture.products['go-rollback']
    const query = new URLSearchParams({ collection: 'tour-products', id: String(product.id), path: `/tour/${product.slug}`, locale: 'vi' })
    const anonymous = await browser.newContext()
    try {
      const response = await anonymous.request.get(`${baseURL}/next/preview?${query}`)
      expect([401, 403]).toContain(response.status())
    } finally {
      await anonymous.close()
    }
    await login(page.request, fixture, 'sideEditor')
    const forbidden = await page.request.get(`${baseURL}/next/preview?${query}`)
    expect([403, 404]).toContain(forbidden.status())
    await login(page.request, fixture, 'goEditor')
    query.set('locale', 'xx')
    const locale = await page.request.get(`${baseURL}/next/preview?${query}`)
    expect(locale.status()).toBe(404)
    const forged = await page.request.post(`${baseURL}/wingsgo/next/preview/handoff`, {
      form: { handoff: 'us075-forged-signature' }, headers: { Origin: baseURL }, maxRedirects: 0,
    })
    expect([400, 401, 403]).toContain(forged.status())
    const state = await (await page.request.get(`${baseURL}/api/tour-authoring/${product.id}?locale=vi`)).json()
    expect(state.departures.length).toBeGreaterThan(0)
    const allowedPublish = await page.request.post(`${baseURL}/api/tour-authoring/${product.id}`, {
      headers: { Origin: baseURL }, data: { action: 'publish', locale: 'vi', revision: state.revision, departureIDs: [state.departures[0].id] },
    })
    // US-090 permits assigned-site editors to publish their content.
    expect(allowedPublish.status()).toBe(200)
    expect((await allowedPublish.json()).committed).toBe(true)
  })

  test('fixture safety guard rejects alternate databases and unsafe flags before Payload loads', () => {
    const safe = {
      DATABASE_URL: 'postgresql://e2e:e2e@127.0.0.1:5592/wings_us092_us087_test',
      PAYLOAD_DB_PUSH: 'false',
      PAYLOAD_SKIP_LOCAL_SQLITE_REPAIR: 'true',
    }
    expect(() => validateUs075Environment(safe)).not.toThrow()
    for (const database of [
      'postgres://e2e:e2e@127.0.0.1:5592/wings_us092_us087_test',
      'postgresql://e2e:e2e@localhost:5592/wings_us092_us087_test',
      'postgresql://e2e:e2e@127.0.0.1:5432/wings_us092_us087_test',
      'postgresql://e2e:e2e@127.0.0.1:5592/production',
      'postgresql://other:e2e@127.0.0.1:5592/wings_us092_us087_test',
      'postgresql://e2e:other@127.0.0.1:5592/wings_us092_us087_test',
      `${safe.DATABASE_URL}?`,
      `${safe.DATABASE_URL}#`,
      `${safe.DATABASE_URL}?sslmode=require`,
      `${safe.DATABASE_URL}#override`,
    ]) {
      expect(() => validateUs075Environment({ ...safe, DATABASE_URL: database })).toThrow()
    }
    for (const unsafe of [
      { PAYLOAD_DB_PUSH: 'true' },
      { PAYLOAD_DROP_DATABASE: 'true' },
      { E09_PREVIEW_STORE_URL: 'file:preview.sqlite' },
      { SMTP_HOST: 'smtp.example.invalid' },
    ]) {
      expect(() => validateUs075Environment({ ...safe, ...unsafe })).toThrow()
    }
  })
}
