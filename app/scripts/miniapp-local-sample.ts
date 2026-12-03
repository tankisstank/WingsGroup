import assert from 'node:assert/strict'
import { getPayload } from 'payload'
import sharp from 'sharp'

assert.equal(process.env.DATABASE_URL, 'postgresql://miniapp@127.0.0.1:5599/wings_miniapp')
assert(!process.env.E09_PREVIEW_STORE_URL)
const { default: config } = await import('../src/payload.config')
const payload = await getPayload({ config })
const common = { locale: 'vi' as const, depth: 0, context: { seed: true, disableRevalidate: true } }
const price = '12.345.678 VND'
const published = { _status: 'published' as const }
const firstDay = '2027-03-14T17:05:00.000Z'
const secondDay = '2027-03-22T04:00:00.000Z'

async function seed() {
  for (const code of ['wings-go', 'wing-side']) {
    const result = await payload.find({ collection: 'sites', where: { code: { equals: code } } })
    const site = result.docs[0] ?? await payload.create({
      collection: 'sites', data: {
        name: code, code, primaryDomain: code + '.localhost', defaultLocale: 'vi', supportedLocales: ['vi'],
      },
    })
    const pageData = {
      ...published, site: site.id, hero: { type: 'none' as const },
      layout: [{ blockType: 'content' as const, columns: [{ size: 'full' as const }] }],
    }
    const catalog = await payload.find({ collection: 'pages', where: { and: [
      { site: { equals: site.id } }, { pathname: { equals: '/tour' } },
    ] } })
    if (code === 'wings-go' && !catalog.docs.length) {
      await payload.create({ collection: 'pages', ...common, data: {
        ...pageData, title: 'Danh mục tour', slug: 'tour', pathname: '/tour',
        wingsGoTourCatalog: { enabled: code === 'wings-go' },
      } })
    }
    for (const name of code === 'wings-go' ? ['control', 'hue', 'draft'] : ['other-site']) {
      const slug = 'miniapp-local-' + name
      const existing = await payload.find({ collection: 'tour-products', ...common, draft: true, where: {
        and: [{ site: { equals: site.id } }, { slug: { equals: slug } }],
      } })
      if (existing.docs.length) continue
      const title = 'Tour thử ' + price
      const wrapper = await payload.create({ collection: 'pages', ...common, data: {
        ...pageData, title, slug, pathname: '/tour/' + slug,
      } })
      const image = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80"><text x="8" y="45" font-size="24">' + price + '</text></svg>')).png().toBuffer()
      const media = await payload.create({ collection: 'media', ...common, data: {
        site: site.id, alt: title, caption: { root: { type: 'root', direction: 'ltr', format: '', indent: 0, version: 1,
          children: [{ type: 'paragraph', version: 1, children: [{ type: 'text', text: price, version: 1 }] }] } },
      }, file: { name: slug + '.png', data: image, size: image.length, mimetype: 'image/png' } })
      const product = await payload.create({ collection: 'tour-products', ...common, data: {
        _status: name === 'draft' ? 'draft' : 'published', title, slug, summary: title, site: site.id,
        wrapperPage: wrapper.id, market: 'vietnam', heroMedia: media.id, durationDays: 2, durationNights: 1,
        primaryCTA: { mode: 'inquiry' }, bcfg: { template: 'dense-retail-default' },
        destinationTags: name === 'control' ? ['hanoi'] : ['hue', 'da-nang'],
        itineraryDays: [{ dayNumber: 1, title, summary: title }],
      } })
      for (const departureDate of [firstDay, secondDay]) {
        await payload.create({ collection: 'tour-departures', ...common, data: {
          ...published, tourProduct: product.id, site: site.id, departureDate, departureCity: 'Huế',
          currency: 'VND', priceFrom: 12345678, availabilityStatus: 'open',
          verifiedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
        } })
      }
      console.log(slug, 'tour-' + product.id)
    }
  }
}
try {
  await seed()
} finally {
  await payload.destroy()
}
process.exit(0)

