import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'

export async function createConcurrencyFixtures(payload: any, authoring: any) {
  const prefix = `us075-concurrency-${randomUUID().slice(0, 8)}`
  const manifest: any = { prefix, createdAt: new Date().toISOString(), owned: [] }
  const manifestPath = `artifacts/us075-concurrency/${prefix}-fixtures.json`
  await mkdir('artifacts/us075-concurrency', { recursive: true })
  const save = () => writeFile(manifestPath, JSON.stringify(manifest, null, 2))
  const requestHolder: { current?: any } = {}
  const create = async (collection: string, options: any) => {
    const document = await payload.create({
      collection,
      overrideAccess: true,
      req: requestHolder.current,
      context: { disableRevalidate: true },
      ...options,
    })
    manifest.owned.push({ collection, id: document.id })
    await save()
    return document
  }
  const user = await create('users', { data: {
    name: prefix,
    email: `${prefix}@example.invalid`,
    password: randomUUID(),
    role: 'super-admin',
  } })
  requestHolder.current = await authoring.createAuthoringRequest(payload, user, 'vi')
  const sites: any = {}
  for (const code of ['wings-go', 'wing-side']) {
    const result = await payload.find({ collection: 'sites', depth: 0, limit: 2, where: { code: { equals: code } } })
    assert.equal(result.docs.length, 1)
    sites[code] = result.docs[0].id
  }
  const { default: sharp } = await import('sharp')
  const bytes = await sharp({ create: { width: 80, height: 80, channels: 3, background: '#146789' } }).png().toBuffer()
  const media = await create('media', { data: { site: sites['wings-go'], alt: prefix }, file: {
    data: bytes, mimetype: 'image/png', name: `${prefix}.png`, size: bytes.length,
  } })
  const productData = (key: string, site: number) => ({
    site,
    slug: `${prefix}-${key}`,
    title: `${prefix}-${key}-published`,
    summary: `${prefix}-${key}-published-summary`,
    market: 'vietnam',
    durationDays: 1,
    durationNights: 0,
    heroMedia: media.id,
    gallery: [media.id],
    itineraryDays: [{ dayNumber: 1, title: 'One day', summary: 'Synthetic own concurrency fixture' }],
    _status: 'draft',
  })
  const product = await create('tour-products', { draft: true, data: productData('main', sites['wings-go']) })
  const secondProduct = await create('tour-products', { draft: true, data: productData('second', sites['wings-go']) })
  const sideProduct = await create('tour-products', { draft: true, data: productData('side', sites['wing-side']) })
  const provisioned = await authoring.provisionAuthoring({ id: product.id, locale: 'vi', payload, req: await authoring.createAuthoringRequest(payload, user, 'vi') })
  assert.ok(provisioned.wrapper)
  const wrapperID = provisioned.wrapper.id
  manifest.owned.push({ collection: 'pages', id: wrapperID })
  await save()
  const departure = await create('tour-departures', { draft: true, data: {
    site: sites['wings-go'],
    tourProduct: product.id,
    departureDate: '2027-06-15T00:00:00.000Z',
    departureCity: `${prefix}-published-city`,
    priceFrom: 12000000,
    currency: 'VND',
    availabilityStatus: 'open',
    _status: 'draft',
  } })
  const variant = await create('departure-variants', { data: {
    site: sites['wings-go'],
    tourProduct: product.id,
    variantKey: prefix,
    label: `${prefix}-variant`,
    status: 'active',
    summaryOverride: 'Published variant',
  } })
  await payload.update({ collection: 'tour-departures', id: departure.id, draft: true, req: requestHolder.current,
    context: { disableRevalidate: true }, data: { variantRef: variant.id } })
  const editor = await create('users', { data: {
    name: `${prefix}-editor`,
    email: `${prefix}-editor@example.invalid`,
    password: randomUUID(),
    role: 'editor',
    sites: [sites['wings-go']],
  } })
  manifest.records = { product: product.id, secondProduct: secondProduct.id, sideProduct: sideProduct.id, wrapperID,
    departure: departure.id, variant: variant.id, user: user.id, editor: editor.id }
  await save()
  return { prefix, manifest, manifestPath, save, sites, user, editor, product, secondProduct, sideProduct, wrapperID, departure, variant }
}
