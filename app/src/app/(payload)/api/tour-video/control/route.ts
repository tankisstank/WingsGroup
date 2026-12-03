import { createHash, timingSafeEqual } from 'node:crypto'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { controlVideo, VideoControlError } from '@/tourVideo/controller'
import { seedVideo } from '@/tourVideo/seed'

const hash = (value: string) => createHash('sha256').update(value).digest()

function identify(header: string | null) {
  if (!header?.startsWith('Bearer ')) return null
  const given = hash(header.slice(7))
  const roles = ['worker', 'operator', 'approver'] as const
  const matched = roles.filter(role => {
    const secret = process.env[`E13_${role.toUpperCase()}_TOKEN`]
    return secret && secret.length >= 32 && timingSafeEqual(given, hash(secret))
  })
  return matched.length === 1 ? matched[0] : null
}

export async function POST(request: Request) {
  if (process.env.E13_VIDEO_ENABLED !== '1') return new Response(null, { status: 404 })
  const role = identify(request.headers.get('authorization'))
  if (!role) return new Response(null, { status: 401 })
  try {
    const reader = request.body?.getReader()
    if (!reader) throw new VideoControlError(400, 'Missing command')
    const chunks: Uint8Array[] = []
    let bytes = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > 16384) {
        await reader.cancel()
        throw new VideoControlError(413, 'Command too large')
      }
      chunks.push(value)
    }
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new SyntaxError()
    const payload = await getPayload({ config })
    if (!payload.db.packageName?.includes('db-postgres')) return new Response(null, { status: 503 })
    if (body.action === 'seed' && role !== 'operator') throw new VideoControlError(403, 'Action forbidden')
    const result = body.action === 'seed' ? await seedVideo(payload, body)
      : await controlVideo((payload.db as unknown as PostgresAdapter).pool, role, body)
    return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    const status = error instanceof VideoControlError ? error.status : error instanceof SyntaxError ? 400 : 500
    return Response.json({ reason: error instanceof VideoControlError ? error.message : 'Command failed' }, { status })
  }
}
