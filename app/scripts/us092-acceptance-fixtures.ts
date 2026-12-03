import 'dotenv/config'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createLocalReq, getPayload } from 'payload'

const database = new URL(process.env.DATABASE_URL || '')
assert.equal(database.protocol, 'postgresql:')
assert.equal(database.hostname, '127.0.0.1')
assert.equal(database.port, '5592')
assert.equal(database.username, 'e2e')
assert.equal(database.password, 'e2e')
assert.equal(database.pathname, '/wings_us092_us087_test')
assert(!database.search && !database.hash)
assert.equal(process.env.PAYLOAD_DB_PUSH, 'false')
assert.notEqual(process.env.PAYLOAD_DROP_DATABASE, 'true')
assert.equal(process.env.PAYLOAD_SKIP_LOCAL_SQLITE_REPAIR, 'true')
assert(!process.env.E09_PREVIEW_STORE_URL && !process.env.E09_PREVIEW_STORE_TOKEN)
const { default: config } = await import('../src/payload.config')
const payload = await getPayload({ config })
const context = { disableRevalidate: true, seed: true }
const req = await createLocalReq({ context }, payload)
const sites = await payload.find({ collection: 'sites', where: { code: { equals: 'wings-go' } } })
const site = sites.docs[0]
assert(site, 'Phase1 bootstrap must create wings-go site')
const originals = await payload.find({
  collection: 'tour-products',
  where: { site: { equals: site.id } },
  depth: 0,
  limit: 1,
})
assert(originals.docs[0], 'Phase1 bootstrap must create a source tour')
const media = originals.docs[0].heroMedia
const productIDs: number[] = []
const dates: string[] = []
const markets = ['korea', 'japan', 'china'] as const
const now = new Date()
const expiresAt = new Date(now.getTime() + 7 * 86400000).toISOString()
for (let index = 0; index < 14; index += 1) {
  const slug = `us092-acceptance-${index + 1}`
  const existing = await payload.find({
    collection: 'tour-products',
    where: { and: [{ site: { equals: site.id } }, { slug: { equals: slug } }] },
    req,
    depth: 0,
  })
  const itineraryDays = [{ dayNumber: 1, title: 'Ngày thử nghiệm', summary: 'Dữ liệu kiểm thử riêng.' }]
  const product = existing.docs[0] || await payload.create({
    collection: 'tour-products',
    draft: false,
    locale: 'vi',
    context,
    req,
    data: {
      _status: 'published',
      site: site.id,
      slug,
      title: `Hành trình kiểm thử ${index + 1}`,
      summary: `Mô tả kiểm thử ${index + 1}`,
      market: markets[index % markets.length],
      durationDays: 5,
      durationNights: 4,
      primaryCTA: { mode: 'inquiry' },
      bcfg: { template: 'dense-retail-default' },
      heroMedia: typeof media === 'object' ? media?.id : media,
      itineraryDays,
    },
  })
  const wrapper = await payload.create({
    collection: 'pages',
    locale: 'vi',
    context,
    req,
    data: {
      _status: 'published',
      site: site.id,
      title: product.title,
      slug,
      pathname: `/tour/${slug}`,
      hero: { type: 'none' },
      layout: [{ blockType: 'content', columns: [{ size: 'full' }] }],
    },
  })
  await payload.update({
    collection: 'tour-products',
    id: product.id,
    locale: 'en',
    context,
    req,
    data: {
      _status: 'published',
      wrapperPage: wrapper.id,
      title: `Acceptance journey ${index + 1}`,
      summary: `Acceptance description ${index + 1}`,
      itineraryDays: [{ dayNumber: 1, title: 'Test day', summary: 'Isolated test content.' }],
    },
  })
  await payload.update({
    collection: 'pages',
    id: wrapper.id,
    locale: 'en',
    context,
    req,
    data: { _status: 'published', title: `Acceptance journey ${index + 1}`, hero: { type: 'none' } },
  })
  const departureDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1 + index % 11, 20)).toISOString()
  dates.push(departureDate.slice(0, 7))
  const departure = await payload.create({
    collection: 'tour-departures',
    locale: 'vi',
    context,
    req,
    data: {
      _status: 'published',
      site: site.id,
      tourProduct: product.id,
      departureDate,
      departureCity: 'Hà Nội',
      airline: 'Vietnam Airlines',
      priceFrom: 10000000 + index * 100000,
      originalPrice: 12000000 + index * 100000,
      currency: 'VND',
      availabilityStatus: 'open',
      verifiedAt: now.toISOString(),
      expiresAt,
    },
  })
  await payload.update({
    collection: 'tour-departures',
    id: departure.id,
    locale: 'en',
    context,
    req,
    data: { _status: 'published', departureCity: 'Hanoi', airline: 'Vietnam Airlines' },
  })
  productIDs.push(product.id)
}
const curation = await payload.create({
  collection: 'tour-curations',
  context,
  req,
  data: {
    site: site.id,
    name: 'US092 acceptance isolated curation',
    isDefault: false,
    featuredTours: productIDs.slice(0, 6),
  },
})
const existingCatalog = await payload.find({
  collection: 'pages',
  where: { and: [{ site: { equals: site.id } }, { pathname: { equals: '/tour' } }] },
  req,
  depth: 0,
})
const catalogData = {
  _status: 'published' as const,
  site: site.id,
  title: 'Danh mục kiểm thử US092',
  slug: 'tour',
  pathname: '/tour',
  hero: { type: 'none' as const },
  layout: [{ blockType: 'content' as const, columns: [{ size: 'full' as const }] }],
  wingsGoTourCatalog: { enabled: true, curation: curation.id, featuredTours: [] },
}
const catalog = existingCatalog.docs[0]
  ? await payload.update({ collection: 'pages', id: existingCatalog.docs[0].id, data: catalogData, req, context, locale: 'vi' })
  : await payload.create({ collection: 'pages', data: catalogData, req, context, locale: 'vi' })
await payload.update({
  collection: 'pages',
  id: catalog.id,
  locale: 'en',
  context,
  req,
  data: { _status: 'published', title: 'US092 acceptance catalog', hero: { type: 'none' } },
})
const manifest = { siteID: site.id, curationID: curation.id, productIDs, dates, catalogID: catalog.id }
await mkdir('artifacts', { recursive: true })
await writeFile('artifacts/us092-fixtures.json', JSON.stringify(manifest, null, 2))
console.log(JSON.stringify(manifest))
await payload.destroy()
process.exit(0)
