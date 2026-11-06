import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { resolvePublicTourRoute } from '@/tours/publicTourRoute'
import {
  authenticatePublicTourLookup,
  PUBLIC_TOUR_NO_STORE,
} from '@/tours/publicTourRouteTransport'

export const dynamic = 'force-dynamic'

export async function GET(request: Request): Promise<Response> {
  const started = Date.now()
  const headers = { 'Cache-Control': PUBLIC_TOUR_NO_STORE }
  try {
    if (!(await authenticatePublicTourLookup(request))) {
      return new Response(null, { status: 403, headers })
    }
    if (request.signal.aborted) return new Response(null, { status: 503, headers })
    const payload = await getPayload({ config: configPromise })
    if (request.signal.aborted || Date.now() - started >= 750) {
      return new Response(null, { status: 503, headers })
    }
    const decision = await resolvePublicTourRoute(payload, request.headers, started + 750)
    return Response.json(decision, { headers })
  } catch {
    // Never log signing headers, cookies or database errors to the public response.
    console.error('Public tour lookup failed', {
      requestID: request.headers.get('x-request-id')?.slice(0, 64),
      reason: request.signal.aborted ? 'client-aborted' : 'lookup-failed',
      durationMS: Date.now() - started,
    })
    return new Response(null, { status: 503, headers })
  }
}

// Next otherwise synthesizes HEAD by running GET; this endpoint accepts only signed GET.
export function HEAD(): Response {
  return new Response(null, { status: 405, headers: { 'Cache-Control': PUBLIC_TOUR_NO_STORE } })
}
