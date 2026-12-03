import { reviewedExcerpt, reviewedRichText, reviewedText } from './channel'
import type { ChannelContext } from './context'

type Span = {
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
}

type RichBlock = {
  type: 'paragraph' | 'heading' | 'ul' | 'ol'
  lines: Span[][]
}

const reviewed = (ctx: ChannelContext, publicId: string, path: string, value: unknown) => {
  if (typeof value !== 'string' || !value.trim()) return null
  return reviewedText(ctx, publicId, path, value)
}

const plainBlocks = (ctx: ChannelContext, publicId: string, path: string, value: unknown): RichBlock[] => {
  if (typeof value !== 'string') return []
  const wholeField = reviewed(ctx, publicId, path, value)
  return value.split(/\n\s*\n/).flatMap((paragraph, index): RichBlock[] => {
    const key = path + '.' + index
    const display = wholeField ? paragraph : reviewed(ctx, publicId, key, paragraph) || reviewedExcerpt(publicId, key, paragraph)
    if (!display?.trim()) return []
    return [{ type: 'paragraph', lines: display.split('\n').map(line => [{ text: line }]) }]
  })
}

const richBlocks = (ctx: ChannelContext, publicId: string, path: string, value: unknown): RichBlock[] => {
  if (!value || typeof value !== 'object' || !('root' in value)) return []
  const root = (value as { root?: { children?: unknown[] } }).root
  if (!Array.isArray(root?.children) || !reviewedRichText(ctx, publicId, path, root)) return []

  const spans = (node: any): Span[] => {
    if (!node || typeof node !== 'object') return []
    if (node.type === 'text') {
      const text = node.text
      if (typeof text !== 'string' || !text) return []
      const format = typeof node.format === 'number' ? node.format : 0
      return [{
        text,
        ...(format & 1 ? { bold: true } : {}),
        ...(format & 2 ? { italic: true } : {}),
        ...(format & 8 ? { underline: true } : {}),
      }]
    }
    if (node.type === 'linebreak') return [{ text: '\n' }]
    if (!['paragraph', 'heading', 'listitem', 'list', 'link', 'autolink'].includes(node.type)) return []
    if (!Array.isArray(node.children)) return []
    return node.children.flatMap(spans)
  }

  return root.children.flatMap((node: any): RichBlock[] => {
    if (!node || typeof node !== 'object') return []
    if (node.type === 'list') {
      const lines = Array.isArray(node.children)
        ? node.children.map(spans).filter((line: Span[]) => line.length)
        : []
      return lines.length ? [{ type: node.listType === 'number' ? 'ol' : 'ul', lines }] : []
    }
    if (node.type !== 'paragraph' && node.type !== 'heading') return []
    const line = spans(node)
    return line.length ? [{ type: node.type, lines: [line] }] : []
  })
}

export function projectDetailContent(ctx: ChannelContext, publicId: string, tour: Record<string, any>, visible: ReadonlySet<string>) {
  const itinerary = (visible.has('itinerary') && Array.isArray(tour.itineraryDays) ? tour.itineraryDays : []).map((day: any, index: number) => {
    const base = `itineraryDays.${index}`
    const content = richBlocks(ctx, publicId, `${base}.content`, day.content)
    return {
      day: day.dayNumber || index + 1,
      title: reviewed(ctx, publicId, `${base}.title`, day.title),
      route: reviewed(ctx, publicId, `${base}.route`, day.route),
      description: content.length
        ? content
        : plainBlocks(ctx, publicId, `${base}.summary`, day.summary),
      meals: reviewed(ctx, publicId, `${base}.meals`, day.meals),
      transport: reviewed(ctx, publicId, `${base}.transport`, day.transport),
      accommodation: reviewed(ctx, publicId, `${base}.accommodation`, day.accommodation),
      notes: ['dayHighlight', 'equipmentNote', 'notes'].flatMap(key => plainBlocks(ctx, publicId, `${base}.${key}`, day[key])),
    }
  })
  const highlights = (visible.has('why-choose') && Array.isArray(tour.highlights) ? tour.highlights : []).flatMap((item: any, index: number) => [
    reviewed(ctx, publicId, `highlights.${index}.title`, item.title),
    reviewed(ctx, publicId, `highlights.${index}.description`, item.description),
  ].filter((value): value is string => Boolean(value)))
  const listBlocks = (items: any, field: string): RichBlock[] => {
    if (!Array.isArray(items)) return []
    const lines = items.flatMap((item, index) => {
      const text = reviewed(ctx, publicId, `${field}.${index}.label`, item?.label)
      return text ? [[{ text }]] : []
    })
    return lines.length ? [{ type: 'ul', lines }] : []
  }
  const services = ['mealsSummary', 'transportSummary', 'operatorNotes'].flatMap((field) =>
    plainBlocks(ctx, publicId, `servicesSummary.${field}`, tour.servicesSummary?.[field]),
  ).concat(listBlocks(tour.servicesSummary?.notes, 'servicesSummary.notes'))
  const faq = (Array.isArray(tour.faqItems) ? tour.faqItems : []).flatMap((item: any, index: number) => {
    const question = reviewed(ctx, publicId, `faqItems.${index}.question`, item.question)
    const answer = plainBlocks(ctx, publicId, `faqItems.${index}.answer`, item.answer)
    return question && answer.length ? [{ question, answer }] : []
  })

  const showServices = visible.has('services')
  return {
    overview: plainBlocks(ctx, publicId, 'summary', tour.summary),
    highlights,
    route: visible.has('route') ? reviewed(ctx, publicId, 'factSummary.routeSummary', tour.factSummary?.routeSummary)
      || reviewed(ctx, publicId, 'routeViz.routeCaption', tour.routeViz?.routeCaption) : null,
    itinerary,
    services: showServices ? services : [],
    accommodation: showServices ? plainBlocks(ctx, publicId, 'servicesSummary.hotelSummary', tour.servicesSummary?.hotelSummary) : [],
    included: showServices ? listBlocks(tour.includes, 'includes') : [],
    excluded: showServices ? listBlocks(tour.excludes, 'excludes') : [],
    conditions: showServices ? [
      ...plainBlocks(ctx, publicId, 'factSummary.holdNote', tour.factSummary?.holdNote),
      ...plainBlocks(ctx, publicId, 'servicesSummary.peakNote', tour.servicesSummary?.peakNote),
      ...plainBlocks(ctx, publicId, 'servicesSummary.peakSurchargeNote', tour.servicesSummary?.peakSurchargeNote),
    ] : [],
    faq: visible.has('faq') ? faq : [],
  }
}
