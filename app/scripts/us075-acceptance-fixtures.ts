import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assertUs075Database } from './us075-database-guard'

export const manifestPath = resolve('artifacts/us075-fixtures.json')
export type Us075Fixture = {
  prefix: string
  createdAt: string
  users: Record<string, { id: number; email: string; password: string }>
  sites: Record<string, { id: number; name: string }>
  products: Record<string, { id: number; slug: string; locale: 'vi' | 'en'; site: number }>
  media: Record<string, number[]>
  departures: Record<string, number[]>
  owned: Array<{ collection: string; id: number }>
}

async function seed() {
  assertUs075Database()
  const [{ getPayload, createLocalReq }, { default: config }, { default: sharp }] = await Promise.all([
    import('payload'),
    import('../src/payload.config'),
    import('sharp'),
  ])
  const payload = await getPayload({ config })
  const fixture: Us075Fixture = {
    prefix: `us075-20261105-${randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
    users: {},
    sites: {},
    products: {},
    media: {},
    departures: {},
    owned: [],
  }
  await mkdir('artifacts', { recursive: true })
  let request: Awaited<ReturnType<typeof createLocalReq>> | undefined
  const save = () => writeFile(manifestPath, `${JSON.stringify(fixture, null, 2)}\n`)
  const create = async (collection: string, options: Record<string, unknown>) => {
    const doc = await payload.create({
      collection,
      overrideAccess: true,
      req: request,
      context: { disableRevalidate: true },
      ...options,
    } as never)
    fixture.owned.push({ collection, id: Number(doc.id) })
    await save()
    return doc as unknown as Record<string, any>
  }
  try {
    for (const code of ['wings-go', 'wing-side']) {
      const result = await payload.find({ collection: 'sites', depth: 0, where: { code: { equals: code } }, limit: 2 })
      assert.equal(result.docs.length, 1, `Resolve site ${code} by code`)
      fixture.sites[code] = { id: Number(result.docs[0].id), name: result.docs[0].name }
    }
    for (const [key, role, codes] of [
      ['superAdmin', 'super-admin', []],
      ['manager', 'site-manager', ['wings-go', 'wing-side']],
      ['goEditor', 'editor', ['wings-go']],
      ['sideEditor', 'editor', ['wing-side']],
    ] as const) {
      const email = `${fixture.prefix}-${key.toLowerCase()}@example.invalid`
      const password = `Us075!${randomUUID()}`
      const doc = await create('users', { data: {
        email,
        password,
        name: `${fixture.prefix} ${key}`,
        role,
        sites: codes.map((code) => fixture.sites[code].id),
      } })
      fixture.users[key] = { id: doc.id, email, password }
      await save()
    }
    const admin = await payload.findByID({ collection: 'users', id: fixture.users.superAdmin.id })
    request = await createLocalReq({ user: admin }, payload)
    for (const [key, code, locale] of [['go', 'wings-go', 'vi'], ['side', 'wing-side', 'en']] as const) {
      const site = fixture.sites[code].id
      fixture.media[key] = []
      for (const color of ['#237cad', '#b76432']) {
        const bytes = await sharp({ create: { width: 640, height: 480, channels: 3, background: color } }).png().toBuffer()
        const name = `${fixture.prefix}-${key}-${fixture.media[key].length}.png`
        const media = await create('media', {
          data: { site, alt: name },
          file: { data: bytes, mimetype: 'image/png', name, size: bytes.length },
        })
        fixture.media[key].push(media.id)
      }
      for (const purpose of ['authoring', 'rollback']) {
        const slug = `${fixture.prefix}-${key}-${purpose}`
        const doc = await create('tour-products', { draft: true, locale, data: {
          site,
          slug,
          title: `${slug} Published marker`,
          summary: `${slug} Published summary`,
          market: 'vietnam',
          durationDays: 1,
          durationNights: 0,
          tourType: 'private',
          heroMedia: fixture.media[key][0],
          gallery: [fixture.media[key][0]],
          itineraryDays: [{ dayNumber: 1, title: `${slug} day 1`, summary: 'Synthetic acceptance itinerary' }],
          _status: 'draft',
        } })
        fixture.products[`${key}-${purpose}`] = { id: doc.id, slug, locale, site }
      }
      fixture.departures[key] = []
      const product = fixture.products[`${key}-authoring`]
      for (const [index, freshness] of ['current', 'expired', 'unverified'].entries()) {
        const doc = await create('tour-departures', { draft: true, locale, data: {
          site,
          tourProduct: product.id,
          departureDate: `2027-03-${String(index + 10).padStart(2, '0')}T00:00:00.000Z`,
          departureCity: `${fixture.prefix}-${freshness}`,
          priceFrom: 12000000 + index,
          currency: 'VND',
          availabilityStatus: 'open',
          verifiedAt: freshness === 'unverified' ? null : new Date(Date.now() - 86400000).toISOString(),
          expiresAt: freshness === 'unverified' ? null : new Date(Date.now() + (freshness === 'current' ? 7 : -1) * 86400000).toISOString(),
          _status: 'draft',
        } })
        fixture.departures[key].push(doc.id)
      }
    }
    await save()
    console.log(JSON.stringify({ status: 'seeded', manifestPath, prefix: fixture.prefix, ownedRecords: fixture.owned.length }))
  } finally {
    await payload.destroy()
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  seed().then(() => process.exit(0)).catch((error) => {
    console.error(error)
    process.exit(1)
  })
}
