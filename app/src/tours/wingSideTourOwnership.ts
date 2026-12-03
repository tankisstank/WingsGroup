import type { PayloadRequest, Where } from 'payload'

const redirectKey = (id: number) => `wing-side:tour-redirect:${id}`

export async function recordWingSideRedirectOwner(
  req: PayloadRequest, id: number, from: string, siteID: number, pageID: number, tourID: number,
) {
  await req.payload.create({
    collection: 'payload-kv', req, overrideAccess: true,
    data: { key: redirectKey(id), data: { from, siteID, pageID, tourID } },
  })
}

export async function readWingSideRedirectOwner(
  req: PayloadRequest, id: unknown, from: string, siteID: string | number, pageID: string | number,
): Promise<number | 'conflict' | null> {
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) return null
  const result = await req.payload.find({
    collection: 'payload-kv', req, overrideAccess: true, limit: 1, depth: 0,
    where: { key: { equals: redirectKey(id) } },
  })
  if (!result.docs.length) return null
  const owner = result.docs[0].data
  if (!owner || typeof owner !== 'object' || Array.isArray(owner) ||
      owner.from !== from || String(owner.siteID) !== String(siteID) ||
      String(owner.pageID) !== String(pageID) || typeof owner.tourID !== 'number' ||
      !Number.isSafeInteger(owner.tourID) || owner.tourID < 1) {
    return 'conflict'
  }
  return owner.tourID
}

export function wingSideOwnerWhere(
  collection: 'pages' | 'tour-products', versions: boolean, id: string | number,
  siteID: string | number, pageID: string | number,
): Where[] {
  const prefix = versions ? 'version.' : ''
  const criteria: Where[] = [
    { [versions ? 'parent' : 'id']: { equals: id } },
    { [prefix + 'site']: { equals: siteID } },
  ]
  if (collection === 'tour-products') {
    // Saving this same tour before linking its first Page creates an unlinked draft version.
    criteria.push({ or: [
      { [prefix + 'wrapperPage']: { equals: pageID } },
      { and: [{ [prefix + '_status']: { equals: 'draft' } }, { [prefix + 'wrapperPage']: { exists: false } }] },
    ] })
  }
  return criteria
}
