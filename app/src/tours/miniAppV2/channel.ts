import { createHash } from 'node:crypto'
import evidence from './reviewed.json'
import { reviewedFields } from './evidence'
import type { ChannelContext } from './context'

type Image = { url: string; alt: string }
type Evidence = {
  text: Record<string, Record<string, string[]>>
  images: Record<string, Record<string, { fingerprint: string; immutableUrl: string }>>
}
const approved: Evidence = evidence
const digest = (value: string) => createHash('sha256').update(value).digest('hex')

export function reviewedText(ctx: ChannelContext, publicId: string, field: string, value?: string | null) {
  const text = value?.trim()
  if (!text) return null
  const hash = digest(text)
  if (ctx.preview || reviewedFields[publicId]?.[field] === hash || approved.text[publicId]?.[field]?.includes(hash)) return value!
  return null
}

export function reviewedTitle(ctx: ChannelContext, publicId: string, title: string, marketLabel: string) {
  return reviewedText(ctx, publicId, 'title', title.trim()) || ('Tour ' + marketLabel)
}

export function reviewedRichText(ctx: ChannelContext, publicId: string, field: string, root: unknown) {
  return ctx.preview || reviewedFields[publicId]?.[field] === digest(JSON.stringify(root))
}

const sentences = new Intl.Segmenter('vi', { granularity: 'sentence' })

export function reviewedExcerpt(publicId: string, field: string, paragraph: string): string | null {
  const entry = reviewedFields[publicId]?.[field + '.excerpt']
  if (!entry) return null
  const [sourceHash, indexes, outputHash] = entry.split(':')
  if (sourceHash !== digest(paragraph.trim())) return null
  const parts = Array.from(sentences.segment(paragraph.trim())).flatMap(part =>
    part.segment.split(/\r?\n/).map(line => line.trim()).filter(Boolean))
  const excerpt = indexes.split(',').map(index => parts[Number(index)]).filter(Boolean).join(' ')
  return excerpt && digest(excerpt) === outputHash ? excerpt : null
}

export function reviewedImage(ctx: ChannelContext, publicId: string, field: string, image?: Image | null): Image | null {
  if (!image) return null
  const url = image.url
  if (!/^\/(?!\/)|^https:\/\//.test(url) || /[\\\x00-\x1f]/.test(url)) return null
  if (ctx.preview) return { url: new URL(url, 'https://wingsgo.vn').href, alt: image.alt }
  const review = approved.images[publicId]?.[field]
  // Only return the reviewed, immutable asset, even if the CMS replaces bytes at its original URL.
  if (!review || !/^https:\/\/wingsgo\.vn\/media\/[a-f0-9]{64}\.(webp|png|jpg|avif)$/.test(review.immutableUrl)
    || review.fingerprint !== digest(JSON.stringify([url, image.alt]))) return null
  return { url: review.immutableUrl, alt: image.alt }
}
