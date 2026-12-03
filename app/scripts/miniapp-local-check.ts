import assert from 'node:assert/strict'
import { getPayload } from 'payload'
import { chromium, expect } from '@playwright/test'

assert.equal(process.env.DATABASE_URL, 'postgresql://miniapp@127.0.0.1:5599/wings_miniapp')
assert(!process.env.E09_PREVIEW_STORE_URL)
const { default: config } = await import('../src/payload.config')
const payload = await getPayload({ config })
const origin = 'http://127.0.0.1:4174'
const common = { locale: 'vi' as const, context: { seed: true, disableRevalidate: true }, depth: 0 }
async function read(path: string, status = 200) {
  const response = await fetch(origin + path)
  assert.equal(response.status, status, path)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const body = await response.text()
  assert.doesNotMatch(body, /12\.345\.678|12345678|VND|miniapp-local-hue\.png|priceFrom/)
  return JSON.parse(body)
}

async function check() {
  const result = await payload.find({ ...common, collection: 'tour-products', where: { slug: { equals: 'miniapp-local-hue' } } })
  const product = result.docs[0]
  assert(product && typeof product.wrapperPage === 'number')
  const wrapper = product.wrapperPage
  const publicId = 'tour-' + product.id
  const detail = '/catalog/' + publicId
  const departures = await payload.find({ ...common, collection: 'tour-departures', sort: 'departureDate', where: { tourProduct: { equals: product.id } } })
  const [first, second] = departures.docs
  assert(first && second)
  const changeDate = (id: number, departureDate: string) => payload.update({
    ...common, collection: 'tour-departures', id, data: { _status: 'published', departureDate },
  })
  const changeStatus = (collection: 'pages' | 'tour-products', id: number, status: 'draft' | 'published') =>
    payload.update({ ...common, collection, id, draft: false, data: { _status: status } })
  const filter = '/catalog?destination=hue&departureDate='
  const cursor = (await read('/catalog?limit=1')).nextCursor
  assert(cursor)
  const continued = '/catalog?limit=1&cursor=' + encodeURIComponent(cursor)
  assert.equal((await read(continued)).items[0].publicId, publicId)
  for (const query of ['destination=invalid', 'departureDate=2027-02-29', 'site=wing-side', 'cursor=invalid', 'destination=hue&destination=hue']) {
    await read('/catalog?' + query, 400)
  }
  for (const slug of ['miniapp-local-other-site', 'miniapp-local-draft']) {
    const control = await payload.find({ ...common, draft: true, collection: 'tour-products', where: { slug: { equals: slug } } })
    await read('/catalog/tour-' + control.docs[0].id, 404)
  }
  await read('/catalog/tour-999999', 404)
  await read('/catalog/tour-3000000000', 404)
  assert.deepEqual((await read(detail)).departureDates, ['2027-03-15', '2027-03-22'])
  assert.deepEqual((await read('/catalog?destination=da-nang&departureDate=2027-03-22')).items[0].departureDates, ['2027-03-22'])
  assert.deepEqual((await read(filter + '2027-03-15')).items[0].departureDates, ['2027-03-15'])
  assert.deepEqual((await read(filter + '2027-03-14')).items, [])
  const browser = await chromium.launch({ channel: 'msedge' })
  const page = await browser.newPage()
  const images: string[] = []
  page.on('request', request => {
    if (request.resourceType() === 'image') images.push(request.url())
  })
  const link = page.getByRole('link', { name: /Huế/ })
  const missing = page.getByText('Tour hiện không khả dụng.')
  try {
    await page.goto(origin)
    await page.getByLabel('Điểm đến').selectOption({ label: 'Huế' })
    await page.getByLabel('Ngày đi').fill('2027-03-15')
    await page.getByRole('button', { name: 'Lọc tour' }).click()
    await link.click()
    const deepLink = page.url()
    await expect(page.getByText(/15\/03\/2027, 22\/03\/2027/)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Chương trình' })).toHaveCount(0)
    assert.doesNotMatch(await page.locator('body').innerText(), /12\.345\.678|VND/)
    await changeDate(first.id, '2027-03-15T17:05:00Z')
    await page.reload()
    await expect(page.getByText(/16\/03\/2027, 22\/03\/2027/)).toBeVisible()
    await page.getByRole('button', { name: 'Quay lại danh sách' }).click()
    await expect(page.getByText('Không có tour phù hợp.')).toBeVisible()
    await expect(page.getByLabel('Điểm đến')).toHaveValue('hue')
    await expect(page.getByLabel('Ngày đi')).toHaveValue('2027-03-15')
    assert.deepEqual((await read(filter + '2027-03-16')).items[0].departureDates, ['2027-03-16'])
    console.log('Published → moved 00:05 VN departure from March 15 to March 16 → stale filter empty; browser reload and Back passed.')
    const hidden = async () => {
      assert(!(await read('/catalog')).items.some((item: { publicId: string }) => item.publicId === publicId))
      assert.deepEqual((await read(continued)).items, [])
      await read(detail, 404)
      await page.goto(deepLink)
      await expect(missing).toBeVisible()
    }
    for (const [collection, id] of [['pages', wrapper], ['tour-products', product.id]] as const) {
      await changeStatus(collection, id, 'draft')
      try { await hidden() } finally { await changeStatus(collection, id, 'published') }
      await read(detail)
    }
    await changeDate(first.id, '2020-01-01T00:00:00Z')
    await changeDate(second.id, '2020-01-02T00:00:00Z')
    await hidden()
    assert.deepEqual(images, [])
    console.log('Unpublished wrapper, unpublished product, and exhausted departures independently removed list, continued page and open link. No image requests.')
  } finally {
    await browser.close()
    await changeDate(first.id, first.departureDate)
    await changeDate(second.id, second.departureDate)
  }
}
try { await check() } finally { await payload.destroy() }
process.exit(0)

