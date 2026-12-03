import { createHash } from 'node:crypto'
import { InvalidQuery } from './context'

export function paginate<T>(rows: T[], ids: string[], params: URLSearchParams, scope: string) {
  const raw = params.get('limit') ?? '6'
  if (!/^(?:[1-9]|1\d|20)$/.test(raw)) throw new InvalidQuery()
  const limit = Number(raw)
  const filters = new URLSearchParams(params)
  filters.delete('cursor')
  filters.sort()
  const version = createHash('sha256').update(JSON.stringify([scope, filters.toString(), ids])).digest('base64url')
  let offset = 0
  const cursor = params.get('cursor')
  if (cursor !== null) {
    const [hash, position] = cursor.split('.')
    offset = Number(position)
    if (hash !== version || !Number.isSafeInteger(offset) || offset < 1 || offset >= rows.length
      || offset % limit !== 0 || cursor !== version + '.' + offset) throw new InvalidQuery()
  }
  return {
    items: rows.slice(offset, offset + limit),
    nextCursor: offset + limit < rows.length ? version + '.' + (offset + limit) : null,
    total: rows.length,
  }
}
