import { createHash } from 'node:crypto'

type Content = Record<string, any>

export const relationKey = (value: any): string =>
  String((value && typeof value === 'object' ? value.id : value) ?? '')

function richText(node: any): string {
  if (!node || typeof node !== 'object') return ''
  if (typeof node.text === 'string') return node.text
  if (node.type === 'linebreak') return '\n'
  if (!Array.isArray(node.children)) return ''
  return node.children.map(richText).join(node.type === 'root' || node.type === 'list' ? '\n' : '')
}

export function videoSnapshot(tour: Content, site: string, draft: boolean) {
  const visibility = draft ? 'draft' : 'published'
  const parts = [site, relationKey(tour.id), 'vi', visibility]
  const identity = JSON.stringify([...parts, relationKey(tour.variantMeta) || 'base'])
  const itinerary = (tour.itineraryDays ?? []).map((day: Content) =>
    [`Ngày ${day.dayNumber}`, day.title, day.route, day.summary, richText(day.content?.root),
      day.transport, day.notes, day.accommodation, day.dayHighlight]
      .filter((value) => typeof value === 'string' && value.trim())
      .map((value) => value.normalize('NFC').trim()).join('\n')
  ).join('\n\n')
  const title = String(tour.title ?? '').normalize('NFC').trim()
  const snapshot = { title, itinerary, visibility, tourId: parts[1], siteId: site, locale: 'vi' }
  const digest = createHash('sha256').update(JSON.stringify([1, title, itinerary])).digest('hex')
  return { scope: JSON.stringify(parts), identity, snapshot, digest }
}
