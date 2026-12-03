import config from '@payload-config'
import { revalidatePath, revalidateTag } from 'next/cache'
import { APIError, createLocalReq, getPayload, ValidationError } from 'payload'

import { AuthoringError } from '@/tours/authoring'
import { isPublicLocale } from '@/utilities/locales'
import { publishWingSideTour, readWingSidePublication } from '@/tours/wingSidePublish'
import { publicLocaleCodes, siteCodeToAliasMap } from '@/utilities/sitePaths'
import { sameOriginCookieMutation } from '../../tour-authoring/[id]/csrf'

type Route = { params: Promise<{ id: string }> }
const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })

async function requestContext(request: Request, route: Route) {
  const id = (await route.params).id
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) throw new AuthoringError('ID Tour không hợp lệ.')
  const locale = new URL(request.url).searchParams.get('locale')
  if (!isPublicLocale(locale)) throw new AuthoringError('Ngôn ngữ chưa được mở công khai.', 422)
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) throw new AuthoringError('Vui lòng đăng nhập.', 401)
  return { req: await createLocalReq({ locale, user, fallbackLocale: false }, payload), tourID: Number(id), locale }
}

function failure(error: unknown) {
  if (error instanceof ValidationError) return json({ message: error.message, errors: error.data.errors }, 422)
  if (error instanceof AuthoringError || error instanceof APIError) {
    const details = error instanceof APIError ? error.data : null
    return json({ message: error.message, field: details?.field ?? 'wrapperPage', conflictLink: details?.conflictLink }, error.status)
  }
  if (error instanceof SyntaxError) return json({ message: 'Dữ liệu yêu cầu không hợp lệ.' }, 400)
  console.error('WingSide publication failed', { name: error instanceof Error ? error.name : 'unknown' })
  return json({ message: 'Không thể xác nhận xuất bản. Tải lại trạng thái Tour và Trang.' }, 500)
}

export async function GET(request: Request, route: Route) {
  try {
    const { req, tourID, locale } = await requestContext(request, route)
    const { tour, liveTour, livePage, publicURL } = await readWingSidePublication(req, tourID, locale)
    return json({
      tourStatus: tour._status, tourUpdatedAt: tour.updatedAt, publicURL,
      liveTourSlug: liveTour?.slug, livePageID: livePage?.id, livePathname: livePage?.pathname,
    })
  } catch (error) {
    return failure(error)
  }
}

export async function POST(request: Request, route: Route) {
  try {
    if (!sameOriginCookieMutation(request)) throw new AuthoringError('Origin không hợp lệ.', 403)
    const { req, tourID, locale } = await requestContext(request, route)
    const input = await request.json()
    if (!input || !Number.isSafeInteger(input.pageID) || input.pageID < 1 ||
        typeof input.tourUpdatedAt !== 'string' || !Number.isFinite(Date.parse(input.tourUpdatedAt)) ||
        typeof input.pageUpdatedAt !== 'string' || !Number.isFinite(Date.parse(input.pageUpdatedAt)) ||
        typeof input.syncPath !== 'boolean') {
      throw new AuthoringError('Thiếu phiên bản Tour hoặc Trang đã xem.', 400)
    }
    const result = await publishWingSideTour(req, { ...input, tourID, locale })
    try {
      for (const path of new Set([result.pathname, result.previousPath])) {
        if (!path) continue
        for (const prefix of ['', '/' + siteCodeToAliasMap['wing-side']]) {
          revalidatePath(prefix + path)
          for (const language of publicLocaleCodes) revalidatePath(prefix + '/' + language + path)
        }
      }
      if (result.renamed) revalidateTag('redirects', 'max')
    } catch {
      req.payload.logger.warn('WingSide publication committed but cache refresh failed')
      return json({ ...result, refreshFailed: true })
    }
    return json(result)
  } catch (error) {
    return failure(error)
  }
}
