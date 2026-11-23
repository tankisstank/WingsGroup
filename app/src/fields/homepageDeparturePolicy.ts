import { APIError, Forbidden, NotFound, type CollectionBeforeChangeHook, type Field } from 'payload'

import { parseHomepageDeparturePolicy } from '@/tours/homepageDeparturePolicy'

export const homepageDeparturePolicyField: Field = {
  name: 'homepageDeparturePolicy',
  type: 'json',
  label: 'Chính sách khởi hành trang chủ',
  access: {
    read: ({ req }) => Boolean(req.user),
  },
  admin: {
    description:
      'Chính sách hiển thị lịch khởi hành trang chủ WingsGo (quy tắc tuyến, ngưỡng ngày làm việc và lịch nghỉ lễ). Chỉ áp dụng cho site WingsGo.',
  },
  validate: (value: unknown) => {
    if (value === null || value === undefined) {
      return true
    }
    const parsed = parseHomepageDeparturePolicy(value)
    if (!parsed) {
      return 'Cấu hình chính sách khởi hành không hợp lệ. Vui lòng kiểm tra version=1, danh sách tuyến không trùng lặp và lịch nghỉ lễ hợp lệ.'
    }
    return true
  },
}

export const validateHomepageDeparturePolicySettings: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
}) => {
  const hasPendingPolicy = Object.prototype.hasOwnProperty.call(
    data || {},
    'homepageDeparturePolicy',
  )
  const policyValue = hasPendingPolicy
    ? data?.homepageDeparturePolicy
    : originalDoc?.homepageDeparturePolicy

  if (policyValue === null || policyValue === undefined) {
    return data
  }

  const effectiveSite = data?.site ?? originalDoc?.site
  const siteID =
    effectiveSite && typeof effectiveSite === 'object' && 'id' in effectiveSite
      ? (effectiveSite as { id: unknown }).id
      : effectiveSite

  if (!siteID) {
    throw new APIError('Chính sách khởi hành trang chủ yêu cầu chọn site hợp lệ.', 400)
  }

  const siteDoc = await req.payload.findByID({
    collection: 'sites',
    depth: 0,
    id: siteID as number | string,
    overrideAccess: true,
    req,
  })

  if (!siteDoc || (siteDoc as { code?: string }).code !== 'wings-go') {
    throw new APIError('Chính sách khởi hành trang chủ chỉ được cấu hình cho site WingsGo.', 400)
  }

  const parsed = parseHomepageDeparturePolicy(policyValue)
  if (!parsed) {
    throw new APIError('Chính sách khởi hành trang chủ không đúng định dạng hoặc chứa dữ liệu không hợp lệ.', 400)
  }

  for (const route of parsed.routes) {
    for (const pid of route.tourProductIDs) {
      let productDoc: Record<string, unknown> | null = null
      try {
        productDoc = (await req.payload.findByID({
          collection: 'tour-products' as never,
          depth: 0,
          id: pid,
          overrideAccess: false,
          req,
        })) as Record<string, unknown> | null
      } catch (err: unknown) {
        const status =
          typeof err === 'object' && err !== null && 'status' in err
            ? (err as { status?: number }).status
            : undefined
        if (
          err instanceof NotFound ||
          err instanceof Forbidden ||
          status === 403 ||
          status === 404 ||
          (err instanceof APIError && (err.status === 403 || err.status === 404))
        ) {
          productDoc = null
        } else {
          throw err
        }
      }

      if (!productDoc) {
        throw new APIError(`Tour product ${pid} không tồn tại hoặc bạn không có quyền truy cập.`, 400)
      }

      const prodSite = productDoc.site
      const prodSiteID =
        prodSite && typeof prodSite === 'object' && 'id' in prodSite
          ? (prodSite as { id: unknown }).id
          : prodSite

      if (String(prodSiteID) !== String(siteID)) {
        throw new APIError(`Tour product ${pid} không thuộc site ${(siteDoc as { code?: string }).code}.`, 400)
      }
    }
  }

  return data
}
