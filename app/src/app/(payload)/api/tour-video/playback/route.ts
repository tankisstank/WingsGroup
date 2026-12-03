import { getPayload } from 'payload'
import config from '@payload-config'
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { getCurrentSite } from '@/utilities/siteContext'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const response = (videoId: string | null) =>
    Response.json({ videoId }, { headers: { 'Cache-Control': 'no-store' } })
  if (process.env.E13_VIDEO_ENABLED !== '1') return response(null)
  const params = new URL(request.url).searchParams
  const tour = params.get('tour') ?? ''
  const variant = params.get('variant') ?? ''
  const digest = params.get('digest') ?? ''
  if (!/^\d{1,18}$/.test(tour) || !/^(?:base|\d{1,18})$/.test(variant) || !/^[a-f0-9]{64}$/.test(digest)) {
    return response(null)
  }
  const site = await getCurrentSite()
  if (site?.code !== 'wings-go') return response(null)
  const payload = await getPayload({ config })
  if (!payload.db.packageName?.includes('db-postgres')) return response(null)
  const pool = (payload.db as unknown as PostgresAdapter).pool
  const identity = JSON.stringify([String(site.id), tour, 'vi', 'published', variant])
  const result = await pool.query(
    "SELECT video_id FROM e13_video_jobs WHERE identity=$1 AND digest=$2 AND state='ready' AND approved",
    [identity, digest],
  )
  const id = result.rows[0]?.video_id
  return response(typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null)
}
