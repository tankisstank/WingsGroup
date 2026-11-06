import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { assertDatabase, loadFixture } from '../../scripts/us077-acceptance-fixtures'

assertDatabase()
const fixture = await loadFixture()
const [{ getPayload }, { default: config }] = await Promise.all([
  import('payload'),
  import('../../src/payload.config'),
])
const payload = await getPayload({ config })
try {
  assert.equal(fixture.tours.length, 4)
  assert.equal(fixture.departures.length, 16)
  assert.equal(fixture.owned.length, 28)
  for (const tour of fixture.tours) {
    for (const locale of ['vi', 'en'] as const) {
      const doc = await payload.findByID({ collection: 'tour-products', id: tour.id, locale, fallbackLocale: false, depth: 1 })
      assert.ok(doc.title.startsWith(fixture.prefix))
      assert.equal(doc._status, 'published')
      assert.equal(doc.itineraryDays.length, 2)
      assert.ok(doc.itineraryDays.every((day) => day.title && day.summary))
      assert.ok(doc.editorialBadges?.every((badge) => badge.label))
      assert.equal((doc.wrapperPage as any).pathname, `/tour/${tour.slug}`)
    }
  }
  const pdf = await payload.findByID({ collection: 'media', id: fixture.pdf.id, depth: 0 })
  assert.equal(pdf.mimeType, 'application/pdf')
  assert.ok(pdf.filename?.startsWith(fixture.prefix))
  const bytes = await readFile(resolve('public/media', pdf.filename!))
  const text = bytes.toString()
  assert.ok(text.startsWith('%PDF-1.4'))
  assert.ok(text.trimEnd().endsWith('%%EOF'))
  const stream = text.match(/\/Length (\d+) >>\nstream\n([\s\S]*?)endstream/)
  assert.ok(stream)
  assert.equal(Buffer.byteLength(stream[2]), Number(stream[1]))
  const xref = text.match(/startxref\n(\d+)/)
  assert.ok(xref)
  assert.equal(bytes.subarray(Number(xref[1]), Number(xref[1]) + 4).toString(), 'xref')
  const curation = await payload.findByID({ collection: 'tour-curations', id: fixture.curationID, depth: 0 })
  assert.equal(curation.isDefault, true)
  assert.deepEqual(curation.featuredTours, fixture.tours.map((tour: any) => tour.id))
  console.log(JSON.stringify({ status: 'PASS', prefix: fixture.prefix, bilingualTours: 4, departures: 16, pdfBytes: bytes.length, ownedRecords: 28 }))
} finally {
  await payload.destroy()
}
process.exit(0)
