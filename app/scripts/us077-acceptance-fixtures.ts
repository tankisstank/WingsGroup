import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { contentBlock } from './lib/payloadSeedBuilders'

export const manifestPath = resolve('artifacts/us077-fixtures.json')
export function assertDatabase() {
  assert.equal(process.env.DATABASE_URL, 'postgresql://e2e:e2e@127.0.0.1:5592/wings_us092_us087_test')
  assert.equal(process.env.PAYLOAD_SECRET, 'us092-us087-disposable-test-only')
  assert.equal(process.env.PAYLOAD_DB_PUSH, 'false')
  assert.notEqual(process.env.PAYLOAD_DROP_DATABASE, 'true')
  assert.equal(process.env.LEAD_DELIVERY_REQUIRED, 'false')
  assert.ok(!process.env.SMTP_HOST)
  for (const [key, value] of Object.entries(process.env)) {
    if (/^E09_PREVIEW_/.test(key)) assert.ok(!value, key)
  }
}
export async function loadFixture() {
  return JSON.parse(await readFile(manifestPath, 'utf8'))
}
async function main() {
  assertDatabase()
  await mkdir(resolve('artifacts'), { recursive: true })
  const [{ getPayload, createLocalReq }, { default: config }] = await Promise.all([
    import('payload'),
    import('../src/payload.config'),
  ])
  const payload = await getPayload({ config })
  const context = { disableRevalidate: true, seed: true }
  try {
    const site = (await payload.find({ collection: 'sites', depth: 0, limit: 2, where: { code: { equals: 'wings-go' } } })).docs
    assert.equal(site.length, 1)
    const siteID = site[0].id
    const settings = (await payload.find({ collection: 'site-settings', depth: 0, where: { site: { equals: siteID } } })).docs[0]
    const pages = (await payload.find({ collection: 'pages', depth: 0, limit: 100, where: { site: { equals: siteID } } })).docs
    const defaults = await payload.find({ collection: 'tour-curations', depth: 0, where: { and: [{ site: { equals: siteID } }, { isDefault: { equals: true } }] } })
    if (process.argv.includes('--inspect')) {
      console.log(JSON.stringify({ site: site[0], settings, pages: pages.map((page) => ({ id: page.id, pathname: page.pathname, hero: page.hero, layout: page.layout, wingsGoTourCatalog: page.wingsGoTourCatalog })), defaults: defaults.docs }, null, 2))
      return
    }
    const requestHolder: { current?: Awaited<ReturnType<typeof createLocalReq>> } = {}
    const fixture: any = {
      prefix: `us077-20261105-${randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(), siteID, settings,
      tours: [], departures: [], owned: [], gaps: [],
    }
    const save = () => writeFile(manifestPath, `${JSON.stringify(fixture, null, 2)}\n`)
    const create = async (collection: string, options: Record<string, unknown>) => {
      const doc = await payload.create({ collection, overrideAccess: true, context, locale: 'vi', req: requestHolder.current, ...options } as never)
      fixture.owned.push({ collection, id: doc.id })
      await save()
      return doc as any
    }
    const user = await create('users', { data: {
      email: `${fixture.prefix}@example.invalid`, password: `Us077!${randomUUID()}`, name: fixture.prefix, role: 'super-admin',
    } })
    requestHolder.current = await createLocalReq({ user }, payload)
    const { default: sharp } = await import('sharp')
    const image = await sharp({ create: { width: 640, height: 480, channels: 3, background: '#167da6' } }).png().toBuffer()
    const media = await create('media', { data: { site: siteID, alt: fixture.prefix }, file: {
      data: image, mimetype: 'image/png', name: `${fixture.prefix}.png`, size: image.length,
    } })
    const chunks = ['%PDF-1.4\n']
    const offsets = [0]
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
      '<< /Length 52 >>\nstream\nBT /F1 12 Tf 20 100 Td (US077 Test itinerary) Tj ET\nendstream',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ]
    for (const [index, object] of objects.entries()) {
      offsets.push(Buffer.byteLength(chunks.join('')))
      chunks.push(`${index + 1} 0 obj\n${object}\nendobj\n`)
    }
    const xref = Buffer.byteLength(chunks.join(''))
    chunks.push(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
    const pdfBytes = Buffer.from(chunks.join(''))
    const pdf = await create('media', { data: { site: siteID, alt: `${fixture.prefix} PDF` }, file: {
      data: pdfBytes, mimetype: 'application/pdf', name: `${fixture.prefix}.pdf`, size: pdfBytes.length,
    } })
    fixture.pdf = { id: pdf.id, url: pdf.url }
    for (const [index, market] of ['korea', 'japan', 'china', 'korea'].entries()) {
      const slug = `${fixture.prefix}-${market}-${index}`
      const tour = await create('tour-products', { locale: 'vi', draft: false, data: {
        site: siteID, slug, title: `${fixture.prefix} ${market} ${index}`, summary: `Synthetic ${market} itinerary acceptance`,
        market, durationDays: 2, durationNights: 1, heroMedia: media.id, gallery: [media.id],
        primaryCTA: { mode: 'inquiry' }, itineraryPdf: index === 0 ? pdf.id : null,
        editorialBadges: [{ kind: 'hot', label: 'US077 Hot' }],
        itineraryDays: [{ dayNumber: 1, title: 'US077 Day one', summary: 'Synthetic arrival and visit' }, { dayNumber: 2, title: 'US077 Day two', summary: 'Synthetic return itinerary' }],
        _status: 'published',
      } })
      await payload.update({ collection: 'tour-products', id: tour.id, locale: 'en', context, req: requestHolder.current, data: {
        title: `${fixture.prefix} ${market} ${index} EN`, summary: `Synthetic ${market} itinerary acceptance EN`,
        editorialBadges: tour.editorialBadges.map((badge: any) => ({ ...badge, label: 'US077 Hot EN' })),
        itineraryDays: tour.itineraryDays.map((day: any) => ({ ...day, title: day.title + ' EN', summary: day.summary + ' EN' })),
      } })
      const wrapper = await create('pages', { locale: 'vi', data: {
        site: siteID, title: tour.title, slug, pathname: `/tour/${slug}`, hero: { type: 'none' }, layout: [contentBlock([{ title: fixture.prefix, paragraph: 'US077 synthetic wrapper', size: 'full' }])], _status: 'published',
      } })
      await payload.update({ collection: 'tour-products', id: tour.id, context, req: requestHolder.current, locale: 'vi', data: { wrapperPage: wrapper.id } })
      fixture.tours.push({ id: tour.id, slug, market, title: tour.title })
      for (const [monthIndex, status] of ['open', 'limited', 'sold-out'].entries()) {
        const date = `${monthIndex === 2 ? '2028' : '2027'}-${monthIndex === 1 ? '04' : '03'}-15`
        const departure = await create('tour-departures', { data: {
          site: siteID, tourProduct: tour.id, departureDate: `${date}T00:00:00.000Z`, departureCity: 'US077 Hanoi',
          airline: market === 'china' ? null : `US077 ${market} Air`, flightNumber: `US${index}${monthIndex}77`,
          priceFrom: 12000777 + index * 1000000, originalPrice: monthIndex === 0 ? 15000777 + index * 1000000 : null,
          loyaltyPoints: monthIndex === 0 ? 777 : null, currency: 'VND', availabilityStatus: status,
          priceBasis: 'per-person', verifiedAt: new Date(Date.now() - 3600000).toISOString(),
          expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(), promoLabel: 'US077 Offer', isFeatured: true, _status: 'published',
        } })
        fixture.departures.push({ id: departure.id, tourID: tour.id, date, status, market })
      }
      const stale = await create('tour-departures', { data: {
        site: siteID, tourProduct: tour.id, departureDate: '2027-05-15T00:00:00.000Z', departureCity: 'US077 stale',
        priceFrom: 777, currency: 'VND', availabilityStatus: 'open', airline: 'US077 stale Air',
        verifiedAt: new Date(Date.now() - 2 * 86400000).toISOString(), expiresAt: new Date(Date.now() - 86400000).toISOString(), _status: 'published',
      } })
      fixture.departures.push({ id: stale.id, tourID: tour.id, date: '2027-05-15', status: 'stale', market })
    }
    const curation = await create('tour-curations', { data: {
      site: siteID, name: fixture.prefix, isDefault: defaults.docs.length === 0, featuredTours: fixture.tours.map((tour: any) => tour.id),
    } })
    fixture.curationID = curation.id
    if (defaults.docs.length) fixture.gaps.push('Existing default curation retained; homepage fixture curation not guaranteed.')
    fixture.baselinePaths = pages.map((page) => page.pathname)
    await save()
    console.log(JSON.stringify({ status: 'seeded', manifestPath, prefix: fixture.prefix, records: fixture.owned.length, gaps: fixture.gaps }))
  } finally {
    await payload.destroy()
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(() => process.exit(0)).catch((error) => {
    console.error(error)
    process.exit(1)
  })
}
