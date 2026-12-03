import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { resolvePublicTourRoute } from '@/tours/publicTourRoute'
import {
  authenticatePublicTourLookup,
  PUBLIC_TOUR_NO_STORE,
} from '@/tours/publicTourRouteTransport'
import {
  boundedPublicTourRequestID,
  classifyPublicTourFailure,
  type PublicTourFailureReason,
} from '@/tours/publicTourFailure'

export const dynamic = 'force-dynamic'

export async function GET(request: Request): Promise<Response> {
  const started = Date.now()
  const headers = { 'Cache-Control': PUBLIC_TOUR_NO_STORE }
  const requestID = boundedPublicTourRequestID(request.headers.get('x-request-id'))
  const logFailure = (reason: PublicTourFailureReason) => {
    console.error('Public tour lookup failed', {
      requestID,
      reason,
      durationMS: Math.max(0, Date.now() - started),
    })
  }
  try {
    if (!(await authenticatePublicTourLookup(request))) {
      logFailure('authentication-rejected')
      return new Response(null, { status: 403, headers })
    }
    if (request.signal.aborted) {
      logFailure('client-aborted')
      return new Response(null, { status: 503, headers })
    }
    const payload = await getPayload({ config: configPromise })
    if (request.signal.aborted) {
      logFailure('client-aborted')
      return new Response(null, { status: 503, headers })
    }
    if (Date.now() - started >= 750) {
      logFailure('deadline-exceeded')
      return new Response(null, { status: 503, headers })
    }
    const decision = await resolvePublicTourRoute(payload, request.headers, started + 750)
    return Response.json(decision, { headers })
  } catch (error) {
    logFailure(request.signal.aborted ? 'client-aborted' : classifyPublicTourFailure(error))
    return new Response(null, { status: 503, headers })
  }
}

// Next otherwise synthesizes HEAD by running GET; this endpoint accepts only signed GET.
export function HEAD(): Response {
  return new Response(null, { status: 405, headers: { 'Cache-Control': PUBLIC_TOUR_NO_STORE } })
}
