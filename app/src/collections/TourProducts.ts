import { syncVideoAfterChange, syncVideoAfterDelete } from '@/tourVideo/queue'
import type { CollectionBeforeValidateHook, CollectionConfig, PayloadRequest } from 'payload'
import type { Site } from '@/payload-types'

import { contentCreateAccess } from '@/access/roles'
import { enforceSiteAccess, siteManagerScopedAccess, siteScopedAccess, siteScopedOrPublished } from '@/access/siteScope'
import { sameSiteFilterOptions, siteField } from '@/fields/site'
import { adminGroups, adminLabel } from '@/utilities/adminLabels'
import { generatePreviewPath } from '@/utilities/generatePreviewPath'
import { APIError, slugField } from 'payload'

import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'
import {
  BoldFeature,
  ItalicFeature,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  UnderlineFeature,
  UnorderedListFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

import {
  revalidateTourProduct,
  revalidateTourProductDelete,
} from './Tours/hooks/revalidateTourContent'
import { tourDestinationOptions, tourTravelStyleOptions } from '@/tours/taxonomy'
import { enforceTourProductPublishSite } from './Tours/hooks/enforceTourProductPublishSite'
import { validateWingSideTourPublication } from './Tours/hooks/validateWingSideTourPublication'
import { normalizeTourSlug } from '@/utilities/normalizeTourSlug'
import { validateEditorialBadges } from '@/tours/editorialBadges'
import { lockTourAuthoringOperation } from '@/tours/authoringLock'

const productSiteField = siteField()
productSiteField.admin = {
  ...productSiteField.admin,
  components: {
    ...productSiteField.admin?.components,
    Field: '@/components/TourAuthoring/TourProductSiteField',
  },
} as NonNullable<typeof productSiteField.admin>

delete productSiteField.admin.position

const relationID = (value: unknown): number | string | null => {
  if (typeof value === 'number' || typeof value === 'string') return value
  return value && typeof value === 'object' && 'id' in value &&
    (typeof value.id === 'number' || typeof value.id === 'string')
    ? value.id
    : null
}

const normalizeTourProductSlug: CollectionBeforeValidateHook = ({ data, originalDoc, req }) => {
  const expected = req.headers?.get('x-tour-draft-revision')
  if (expected && expected !== originalDoc?.updatedAt) {
    throw new APIError('Bản nháp đã thay đổi. Hãy tải lại tour trước khi xuất bản.', 409)
  }
  if (!data || typeof data.slug !== 'string') return data

  return {
    ...data,
    slug: normalizeTourSlug(data.slug),
  }
}

export const TourProducts: CollectionConfig = {
  slug: 'tour-products',
  access: {
    create: contentCreateAccess,
    delete: siteManagerScopedAccess(),
    read: siteScopedOrPublished(),
    update: siteScopedAccess(),
  },
  admin: {
    components: {
      beforeList: [
        '@/components/AdminGuidance/TourProductListGuidance',
        '@/components/ContentLocaleControl#ContentLocaleListControl',
      ],
      edit: {
        PublishButton: '@/components/TourAuthoring/TourPublishButton',
        beforeDocumentControls: [
          '@/components/ContentLocaleControl#ContentLocaleCompactDocumentControl',
          '@/components/TourItineraryValidationNavigator',
        ],
      },
    },
    description:
      'Tour có cấu trúc dùng chung cho WingsGo và WingSide. Dữ liệu này là nguồn thật để render trang tour và discovery theo site.',
    defaultColumns: ['title', 'site', 'tourType', 'destinationTags', 'travelStyles', 'updatedAt'],
    group: adminGroups.content,
    livePreview: {
      url: ({ data, req }) => {
        if (relationID(data?.wrapperPage) === null) return null

        return generatePreviewPath({
          id: data.id as number | string | null | undefined,
          collection: 'tour-products',
          req,
          site: data.site as number | Site | null | undefined,
          slug: data.slug,
        })
      },
    },
    preview: (data, { req }) => {
      if (relationID(data.wrapperPage) === null) return null

      return generatePreviewPath({
        id: data.id as number | string | null | undefined,
        collection: 'tour-products',
        req,
        site: data.site as number | Site | null | undefined,
        slug: data.slug as string,
      })
    },
    useAsTitle: 'title',
  },
  defaultPopulate: {
    title: true,
    slug: true,
    market: true,
    durationDays: true,
    durationNights: true,
    summary: true,
    heroMedia: true,
    itineraryPdf: true,
  },
  fields: [
    {
      name: 'title',
      admin: { components: { Cell: '@/components/AdminCells/LocalizedTitleCell' } },
      label: 'Tên tour',
      localized: true,
      required: true,
      type: 'text',
    },
    {
      name: 'tourProductSiteGuidance',
      type: 'ui',
      admin: { components: { Field: '@/components/AdminGuidance/TourProductEditGuidance' } },
    },
    productSiteField,
    slugField({
      slugify: normalizeTourSlug,
      overrides: (field) => {
        field.fields = field.fields.map((item) => {
          if ('name' in item && item.name === 'slug') {
            return {
              ...item,
              label: 'Đường dẫn tour',
              localized: false,
              admin: {
                ...('admin' in item && item.admin ? item.admin : {}),
                components: {
                  ...('admin' in item && item.admin?.components ? item.admin.components : {}),
                  Field: '@/components/TourAuthoring/TourSlugField',
                },
                description: 'Slug quyết định URL /tour/<slug> và phải khớp pathname của wrapper Page.',
              },
            } as typeof item
          }

          if ('name' in item && item.name === 'generateSlug') {
            return {
              ...item,
              label: 'Tự tạo đường dẫn từ tiêu đề tour',
            } as typeof item
          }

          return item
        }) as typeof field.fields

        delete field.admin?.position
        return field
      },
    }),
    {
      name: 'wrapperPage',
      label: 'Trang tour trên website',
      type: 'relationship',
      relationTo: 'pages',
      filterOptions: sameSiteFilterOptions,
      admin: {
        components: { Field: '@/components/TourAuthoring/WingSideWrapperField' },
        description: 'Tạo hoặc chọn trang cùng site cho tour. Có thể lưu nháp tour khi chưa có trang.',
      },
    },
    {
      name: 'market',
      label: 'Thị trường',
      required: true,
      type: 'select',
      options: [
        { label: 'Hàn Quốc', value: 'korea' },
        { label: 'Nhật Bản', value: 'japan' },
        { label: 'Trung Quốc', value: 'china' },
        { label: 'Việt Nam', value: 'vietnam' },
        { label: 'Thái Lan', value: 'thailand' },
        { label: 'Campuchia', value: 'cambodia' },
        { label: 'Lào', value: 'laos' },
        { label: 'Myanmar', value: 'myanmar' },
        { label: 'Đông Dương', value: 'indochina' },
        { label: 'Thị trường khác', value: 'other' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'tourCode',
      label: 'Mã tour',
      type: 'text',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'tourType',
      label: 'Phân loại tour',
      type: 'select',
      options: [
        { label: 'Small group', value: 'group' },
        { label: 'Private', value: 'private' },
        { label: 'Small group + Private', value: 'hybrid' },
      ],
      admin: {
        description:
          'Phân loại nội dung tour. Với WingsGo, trường WingSide-only được ẩn trong Admin nhưng dữ liệu cũ vẫn được giữ.',
        position: 'sidebar',
        condition: (data) => {
          const site = data.site
          return !(site && typeof site === 'object' && 'code' in site && site.code === 'wings-go')
        },
      },
    },
    {
      name: 'destinationTags',
      label: 'Điểm đến',
      type: 'select',
      hasMany: true,
      index: true,
      options: [...tourDestinationOptions],
      admin: {
        description: 'Key ổn định để lọc tour; nhãn hiển thị do CMS quản lý.',
        position: 'sidebar',
      },
    },
    {
      name: 'travelStyles',
      label: 'Phong cách du lịch',
      type: 'select',
      hasMany: true,
      index: true,
      options: [...tourTravelStyleOptions],
      admin: {
        description: 'Phân loại biên tập có kiểm soát; không suy đoán từ tiêu đề.',
        position: 'sidebar',
      },
    },
    {
      name: 'taxonomyProvenance',
      label: 'Đối soát taxonomy',
      type: 'json',
      admin: {
        description: 'Revision, bằng chứng và thời điểm gán taxonomy gần nhất.',
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'sourceProvenance',
      label: 'Nguồn import / đối soát',
      type: 'json',
      admin: {
        description:
          'Dữ liệu máy đọc để truy vết source system, source ID/URL/hash, batch import và bảng giá gốc.',
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'priceFrom',
      label: 'Giá từ',
      min: 0,
      type: 'number',
      admin: { position: 'sidebar' },
    },
    {
      name: 'currency',
      label: 'Tiền tệ giá từ',
      type: 'text',
      defaultValue: 'USD',
      admin: { position: 'sidebar' },
    },
    {
      name: 'durationDays',
      label: 'Số ngày',
      min: 1,
      required: true,
      type: 'number',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'durationNights',
      label: 'Số đêm',
      min: 0,
      required: true,
      type: 'number',
      admin: {
        position: 'sidebar',
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Lịch bay & xuất bản',
          fields: [
            {
              name: 'editorialBadges',
              label: 'Nhãn biên tập trên card',
              type: 'array',
              maxRows: 3,
              admin: {
                description:
                  'Nhãn biên tập trên card tour (homepage, /tour, thị trường). hot = viền gradient cầu vồng 2px; specialized/vip = sticker góc trên trái. Tối đa 3 nhãn, mỗi loại (hot, specialized, vip) tối đa 1 nhãn.',
              },
              validate: validateEditorialBadges,
              fields: [
                {
                  name: 'kind',
                  label: 'Loại nhãn',
                  type: 'select',
                  required: true,
                  options: [
                    { label: 'Tour hot (hot)', value: 'hot' },
                    { label: 'Chuyên biệt (specialized)', value: 'specialized' },
                    { label: 'VIP (vip)', value: 'vip' },
                  ],
                  admin: {
                    components: {
                      Field: '@/components/TourAuthoring/EditorialBadgeKindField',
                    },
                    description:
                      'Chọn loại nhãn biên tập. Khi chọn, CMS tự động điền sẵn nhãn hiển thị theo locale.',
                  },
                },
                {
                  name: 'label',
                  label: 'Nhãn hiển thị',
                  type: 'text',
                  required: true,
                  localized: true,
                  admin: {
                    description:
                      'Nhãn hiển thị cho loại badge tương ứng. Có thể giữ giá trị mặc định hoặc tùy chỉnh theo locale.',
                  },
                },
              ],
            },
            {
              name: 'tourAuthoringPanel',
              type: 'ui',
              admin: { components: { Field: '@/components/TourAuthoring#default' } },
            },
          ],
        },
        {
          label: 'Tổng quan',
          fields: [
            {
              name: 'summary',
              label: 'Tóm tắt bán hàng',
              localized: true,
              required: true,
              type: 'textarea',
            },
            {
              name: 'heroMedia',
              label: 'Ảnh hero public của tour',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description: 'Ảnh lớn ở đầu trang /tour/<slug>. Nhập tại TourProduct này; ảnh Hero của Wrapper Page không được dùng thay thế. Hãy lưu nháp rồi mở Preview bản nháp trước khi publish.',
              },
            },
            {
              name: 'gallery',
              label: 'Gallery hình ảnh',
              type: 'relationship',
              relationTo: 'media',
              hasMany: true,
              admin: {
                components: {
                  afterInput: ['@/components/TourGalleryField#default'],
                },
                description: 'Giữ nguyên thứ tự quan hệ. Thêm/xóa bằng Media picker; xóa ở đây không xóa bản ghi Media.',
              },
            },
            {
              name: 'highlights',
              label: 'Điểm nổi bật',
              type: 'array',
              fields: [
                {
                  name: 'title',
                  label: 'Tiêu đề',
                  localized: true,
                  required: true,
                  type: 'text',
                },
                {
                  name: 'description',
                  label: 'Mô tả',
                  localized: true,
                  required: true,
                  type: 'textarea',
                },
              ],
            },
          ],
        },
        {
          label: 'Tóm tắt dịch vụ',
          fields: [
            {
              name: 'factSummary',
              label: 'Thông tin quyết định',
              type: 'group',
              fields: [
                {
                  name: 'routeSummary',
                  label: 'Tuyến tour',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'mealsSummary',
                  label: 'Bữa ăn',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'groupSizeSummary',
                  label: 'Quy mô đoàn',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'operatorNote',
                  label: 'Điều hành',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'holdNote',
                  label: 'Giữ chỗ',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'hotelSummary',
                  label: 'Khách sạn',
                  localized: true,
                  type: 'text',
                },
              ],
            },
            {
              name: 'reviewSnapshot',
              label: 'Review snapshot',
              type: 'group',
              fields: [
                {
                  name: 'score',
                  label: 'Điểm đánh giá',
                  type: 'number',
                },
                {
                  name: 'reviewCount',
                  label: 'Số review',
                  type: 'number',
                },
                {
                  name: 'travelerCount',
                  label: 'Số khách đã đi',
                  type: 'number',
                },
                {
                  name: 'sourceLabel',
                  label: 'Nguồn review',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'whyGuestsChoose',
                  label: 'Vì sao khách chọn',
                  localized: true,
                  type: 'textarea',
                },
                {
                  name: 'proofQuotes',
                  label: 'Quote minh chứng',
                  type: 'array',
                  fields: [
                    {
                      name: 'quote',
                      label: 'Trích dẫn',
                      localized: true,
                      required: true,
                      type: 'textarea',
                    },
                    {
                      name: 'author',
                      label: 'Tên người nói',
                      localized: true,
                      type: 'text',
                    },
                  ],
                },
              ],
            },
            {
              name: 'routeViz',
              label: 'Lộ trình & điểm dừng',
              type: 'group',
              fields: [
                {
                  name: 'mapImage',
                  label: 'Ảnh lộ trình / bản đồ',
                  type: 'upload',
                  relationTo: 'media',
                },
                {
                  name: 'routeCaption',
                  label: 'Chú thích lộ trình',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'stops',
                  label: 'Các điểm dừng',
                  type: 'array',
                  fields: [
                    {
                      name: 'order',
                      label: 'Thứ tự',
                      required: true,
                      type: 'number',
                    },
                    {
                      name: 'label',
                      label: 'Tên điểm',
                      localized: true,
                      required: true,
                      type: 'text',
                    },
                    {
                      name: 'type',
                      label: 'Loại điểm',
                      type: 'select',
                      defaultValue: 'sightseeing',
                      options: [
                        { label: 'Điểm đi', value: 'origin' },
                        { label: 'Điểm đến', value: 'arrival' },
                        { label: 'Tham quan', value: 'sightseeing' },
                        { label: 'Ngủ đêm', value: 'overnight' },
                        { label: 'Chặng về', value: 'return' },
                      ],
                    },
                  ],
                },
                {
                  name: 'travelLegs',
                  label: 'Chặng di chuyển',
                  type: 'array',
                  fields: [
                    {
                      name: 'from',
                      label: 'Từ',
                      localized: true,
                      required: true,
                      type: 'text',
                    },
                    {
                      name: 'to',
                      label: 'Đến',
                      localized: true,
                      required: true,
                      type: 'text',
                    },
                    {
                      name: 'mode',
                      label: 'Phương thức',
                      localized: true,
                      type: 'text',
                    },
                  ],
                },
              ],
            },
            {
              name: 'badges',
              label: 'Badge',
              type: 'array',
              fields: [
                {
                  name: 'label',
                  label: 'Nhãn',
                  localized: true,
                  required: true,
                  type: 'text',
                },
              ],
            },
            {
              name: 'marketCard',
              label: 'Market card (trang thị trường)',
              type: 'group',
              admin: {
                description:
                  'Dữ liệu hiển thị cho card tour trên trang thị trường. Badge và selling line ở đây được CMS kiểm soát, không suy đoán từ tiêu đề hay giá.',
              },
              fields: [
                {
                  name: 'thumbnailOverride',
                  label: 'Ảnh thumbnail riêng',
                  type: 'upload',
                  relationTo: 'media',
                },
                {
                  name: 'badges',
                  label: 'Badge market card',
                  type: 'array',
                  maxRows: 3,
                  admin: {
                    description:
                      'Tối đa 3 badge, ví dụ: Phù hợp người mới đi, Giá tốt, Line bán chạy.',
                  },
                  fields: [
                    {
                      name: 'label',
                      label: 'Nhãn',
                      localized: true,
                      required: true,
                      type: 'text',
                    },
                  ],
                },
                {
                  name: 'sellingLine',
                  label: 'Selling line',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'priorityLabel',
                  label: 'Nhãn ưu tiên',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'featuredReason',
                  label: 'Lý do nổi bật',
                  localized: true,
                  type: 'textarea',
                },
              ],
            },
            {
              name: 'primaryCTA',
              label: 'CTA chính',
              type: 'group',
              fields: [
                {
                  name: 'mode',
                  label: 'Kiểu CTA',
                  required: true,
                  type: 'select',
                  defaultValue: 'inquiry',
                  options: [
                    { label: 'Inquiry', value: 'inquiry' },
                    { label: 'Hold seat', value: 'hold-seat' },
                    { label: 'Request quote', value: 'request-quote' },
                    { label: 'Contact', value: 'contact' },
                  ],
                },
                {
                  name: 'label',
                  label: 'Nhãn nút',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'href',
                  label: 'Link đích',
                  type: 'text',
                },
                {
                  name: 'leadFormVariant',
                  label: 'Lead form variant',
                  type: 'text',
                },
                {
                  name: 'bookingIntentMode',
                  label: 'Booking intent mode',
                  type: 'text',
                },
              ],
            },
          ],
        },
        {
          label: 'Lịch trình',
          fields: [
            {
              name: 'itineraryPdf',
              label: 'Tải lịch trình PDF (tùy chọn)',
              type: 'upload',
              relationTo: 'media',
              filterOptions: sameSiteFilterOptions,
              admin: {
                description: 'Chỉ chọn file PDF đã tải lên Media cùng site.',
              },
              validate: async (
                value: unknown,
                { req, siblingData }: { req: PayloadRequest; siblingData: Record<string, unknown> },
              ) => {
                if (!value) return true
                const id =
                  typeof value === 'object' && 'id' in value
                    ? (value as { id?: number | string }).id
                    : value
                if (typeof id !== 'string' && typeof id !== 'number') {
                  return 'Tệp lịch trình không hợp lệ.'
                }
                if (id === '') return true
                try {
                  const media = await req.payload.findByID({
                    collection: 'media',
                    depth: 0,
                    id,
                    overrideAccess: true,
                  })
                  if (
                    !relationID(siblingData.site) ||
                    String(relationID(media.site)) !== String(relationID(siblingData.site))
                  ) {
                    return 'Tệp lịch trình phải thuộc cùng site với tour.'
                  }
                  return media?.mimeType === 'application/pdf' || 'Lịch trình phải là file PDF.'
                } catch {
                  return 'Không thể xác minh file lịch trình.'
                }
              },
            },
            {
              name: 'itineraryDays',
              label: 'Ngày hành trình',
              type: 'array',
              required: true,
              admin: {
                className: 'tour-itinerary-days',
                components: {
                  RowLabel: '@/components/TourItineraryRowLabel',
                },
                initCollapsed: true,
              },
              fields: [
                {
                  name: 'dayNumber',
                  label: 'Ngày số',
                  min: 1,
                  required: true,
                  type: 'number',
                },
                {
                  name: 'title',
                  label: 'Tiêu đề',
                  localized: true,
                  required: true,
                  type: 'text',
                },
                {
                  name: 'route',
                  label: 'Tuyến / thành phố',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'summary',
                  label: 'Mô tả tóm tắt (Teaser / Fallback)',
                  localized: true,
                  required: true,
                  type: 'textarea',
                  admin: {
                    description:
                      'Đoạn tóm tắt ngắn làm teaser hiển thị ngoài danh mục và làm bản plain-text fallback.',
                  },
                },
                {
                  name: 'content',
                  label: 'Nội dung chi tiết trong ngày',
                  localized: true,
                  required: false,
                  type: 'richText',
                  admin: {
                    description:
                      'Nội dung chi tiết trong ngày hiển thị trong tab lịch trình tour. Hỗ trợ định dạng in đậm mốc giờ, gạch đầu dòng và chèn link an toàn.',
                  },
                  editor: lexicalEditor({
                    features: [
                      ParagraphFeature(),
                      BoldFeature(),
                      ItalicFeature(),
                      UnderlineFeature(),
                      UnorderedListFeature(),
                      OrderedListFeature(),
                      LinkFeature({
                        enabledCollections: ['pages', 'posts'],
                        fields: ({ defaultFields }) => {
                          const defaultFieldsWithoutUrl = defaultFields.filter((field) => {
                            if ('name' in field && field.name === 'url') return false
                            return true
                          })

                          return [
                            ...defaultFieldsWithoutUrl,
                            {
                              name: 'url',
                              type: 'text',
                              admin: {
                                condition: (_data, siblingData) =>
                                  siblingData?.linkType !== 'internal',
                              },
                              label: ({ t }) => t('fields:enterURL'),
                              required: true,
                              validate: ((value: unknown, options: { siblingData?: Record<string, unknown> }) => {
                                if (options?.siblingData?.linkType === 'internal') {
                                  return true
                                }
                                if (!value) return 'URL is required'
                                if (typeof value !== 'string') return 'URL không hợp lệ'
                                const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim()
                                if (!cleaned) return 'URL is required'
                                if (cleaned.startsWith('/') && !cleaned.startsWith('//')) return true
                                if (cleaned.startsWith('#') || cleaned.startsWith('./')) return true
                                if (cleaned.startsWith('//')) return 'Protocol-relative URLs are not allowed'
                                try {
                                  const parsed = new URL(cleaned, 'https://wingstravel.vn')
                                  const protocol = parsed.protocol.toLowerCase()
                                  if (['http:', 'https:', 'mailto:', 'tel:'].includes(protocol)) {
                                    return true
                                  }
                                  return 'Chỉ chấp nhận các liên kết https, http, mailto, tel hoặc đường dẫn nội bộ (bắt đầu bằng /).'
                                } catch {
                                  return 'Định dạng URL không hợp lệ.'
                                }
                              }) as any,
                            },
                          ]
                        },
                      }),
                    ],
                  }),
                },
                {
                  name: 'meals',
                  label: 'Bữa ăn',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'transport',
                  label: 'Di chuyển',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'accommodation',
                  label: 'Lưu trú',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'notes',
                  label: 'Ghi chú',
                  localized: true,
                  type: 'textarea',
                },
                {
                  name: 'dayTheme',
                  label: 'Theme trong ngày',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'dayHighlight',
                  label: 'Điểm nhấn bán hàng',
                  localized: true,
                  type: 'textarea',
                },
                {
                  name: 'sleepingStandard',
                  label: 'Tiêu chuẩn nghỉ đêm',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'equipmentNote',
                  label: 'Ghi chú phương tiện / tiện ích',
                  localized: true,
                  type: 'text',
                },
                {
                  name: 'media',
                  label: 'Ảnh minh họa',
                  type: 'upload',
                  relationTo: 'media',
                },
                {
                  name: 'gallery',
                  label: 'Gallery trong ngày',
                  type: 'relationship',
                  relationTo: 'media',
                  hasMany: true,
                },
              ],
            },
          ],
        },
        {
          label: 'Dịch vụ / FAQ',
          fields: [
            {
              name: 'includes',
              label: 'Bao gồm',
              type: 'array',
              fields: [
                {
                  name: 'label',
                  label: 'Mục',
                  localized: true,
                  required: true,
                  type: 'text',
                },
              ],
            },
            {
              name: 'excludes',
              label: 'Không bao gồm',
              type: 'array',
              fields: [
                {
                  name: 'label',
                  label: 'Mục',
                  localized: true,
                  required: true,
                  type: 'text',
                },
              ],
            },
            {
              name: 'servicesSummary',
              label: 'Tóm tắt dịch vụ',
              type: 'group',
              fields: [
                {
                  name: 'hotelSummary',
                  label: 'Khách sạn / nghỉ đêm',
                  localized: true,
                  type: 'textarea',
                },
                {
                  name: 'mealsSummary',
                  label: 'Ăn uống',
                  localized: true,
                  type: 'textarea',
                },
                {
                  name: 'transportSummary',
                  label: 'Di chuyển',
                  localized: true,
                  type: 'textarea',
                },
                {
                  name: 'operatorNotes',
                  label: 'Lưu ý điều hành',
                  localized: true,
                  type: 'textarea',
                },
                {
                  name: 'notes',
                  label: 'Lưu ý quan trọng',
                  type: 'array',
                  fields: [
                    {
                      name: 'label',
                      label: 'Mục',
                      localized: true,
                      required: true,
                      type: 'text',
                    },
                  ],
                },
              ],
            },
            {
              name: 'faqItems',
              label: 'FAQ',
              type: 'array',
              fields: [
                {
                  name: 'question',
                  label: 'Câu hỏi',
                  localized: true,
                  required: true,
                  type: 'text',
                },
                {
                  name: 'answer',
                  label: 'Trả lời',
                  localized: true,
                  required: true,
                  type: 'textarea',
                },
              ],
            },
            {
              name: 'relatedTours',
              label: 'Tour liên quan',
              type: 'relationship',
              relationTo: 'tour-products' as any,
              hasMany: true,
              filterOptions: sameSiteFilterOptions,
            },
          ],
        },
        {
              label: 'Builder',
          fields: [
            {
              name: 'bcfg',
              label: 'Cấu hình hiển thị',
              type: 'group',
              fields: [
                {
                  name: 'template',
                  label: 'Template',
                  required: true,
                  type: 'select',
                  defaultValue: 'dense-retail-default',
                  options: [
                    { label: 'Dense retail default', value: 'dense-retail-default' },
                    { label: 'Dense retail variant', value: 'dense-retail-variant' },
                  ],
                },
                {
                  name: 'stickyCTAEnabled',
                  label: 'Bật sticky CTA',
                  type: 'checkbox',
                  defaultValue: true,
                },
                {
                  name: 'ctaStyle',
                  label: 'Kiểu CTA mặc định',
                  type: 'select',
                  defaultValue: 'hold-seat',
                  options: [
                    { label: 'Giữ chỗ', value: 'hold-seat' },
                    { label: 'Nhận tư vấn', value: 'inquiry' },
                    { label: 'Báo giá', value: 'request-quote' },
                  ],
                },
                {
                  name: 'routeMode',
                  label: 'Kiểu route visual',
                  type: 'select',
                  defaultValue: 'route-map',
                  options: [
                    { label: 'Bản đồ tuyến', value: 'route-map' },
                    { label: 'Stop timeline', value: 'stop-timeline' },
                  ],
                },
                {
                  name: 'itinMode',
                  label: 'Kiểu hiển thị itinerary',
                  type: 'select',
                  defaultValue: 'timeline-cards',
                  options: [
                    { label: 'Timeline cards', value: 'timeline-cards' },
                    { label: 'Accordion', value: 'accordion' },
                  ],
                },
                {
                  name: 'depMode',
                  label: 'Kiểu hiển thị lịch khởi hành',
                  type: 'select',
                  defaultValue: 'matrix',
                  options: [
                    { label: 'Matrix', value: 'matrix' },
                    { label: 'Cards', value: 'cards' },
                  ],
                },
              ],
            },
            {
              name: 'sectionVisibility',
              label: 'Section hiển thị',
              type: 'select',
              hasMany: true,
              defaultValue: [
                'hero',
                'facts',
                'why-choose',
                'route',
                'itinerary',
                'services',
                'departures',
                'faq',
                'related',
              ],
              options: [
                { label: 'Hero', value: 'hero' },
                { label: 'Facts', value: 'facts' },
                { label: 'Why choose', value: 'why-choose' },
                { label: 'Lộ trình', value: 'route' },
                { label: 'Itinerary', value: 'itinerary' },
                { label: 'Services', value: 'services' },
                { label: 'Departures', value: 'departures' },
                { label: 'FAQ', value: 'faq' },
                { label: 'Related', value: 'related' },
                { label: 'Reviews proof', value: 'reviews' },
                { label: 'Sticky CTA', value: 'sticky-cta' },
              ],
            },
            {
              name: 'sectionOrder',
              label: 'Thứ tự section',
              type: 'select',
              hasMany: true,
              defaultValue: [
                'hero',
                'facts',
                'reviews',
                'why-choose',
                'route',
                'itinerary',
                'services',
                'departures',
                'faq',
                'related',
                'sticky-cta',
              ],
              options: [
                { label: 'Hero', value: 'hero' },
                { label: 'Facts', value: 'facts' },
                { label: 'Reviews proof', value: 'reviews' },
                { label: 'Why choose', value: 'why-choose' },
                { label: 'Lộ trình', value: 'route' },
                { label: 'Itinerary', value: 'itinerary' },
                { label: 'Services', value: 'services' },
                { label: 'Departures', value: 'departures' },
                { label: 'FAQ', value: 'faq' },
                { label: 'Related', value: 'related' },
                { label: 'Sticky CTA', value: 'sticky-cta' },
              ],
            },
            {
              name: 'variantStrategy',
              label: 'Cách ưu tiên nội dung biến thể',
              type: 'select',
              defaultValue: 'product-first',
              options: [
                { label: 'Ưu tiên tour gốc', value: 'product-first' },
                { label: 'Ưu tiên variant nổi bật', value: 'variant-first' },
              ],
            },
          ],
        },
        {
          name: 'meta',
          label: 'SEO',
          localized: true,
          fields: [
            OverviewField({
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
              imagePath: 'meta.image',
            }),
            MetaTitleField({ hasGenerateFn: true }),
            MetaImageField({ relationTo: 'media' }),
            MetaDescriptionField({}),
            {
              name: 'breadcrumbLabel',
              label: 'Nhãn breadcrumb',
              type: 'text',
            },
            PreviewField({
              hasGenerateFn: true,
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
            }),
          ],
        },
      ],
    },
  ],
  labels: {
    plural: adminLabel('Tour Products', 'Tour Products'),
    singular: adminLabel('Tour Product', 'Tour Product'),
  },
  hooks: {
    afterChange: [syncVideoAfterChange, revalidateTourProduct],
    afterDelete: [syncVideoAfterDelete, revalidateTourProductDelete],
    beforeOperation: [lockTourAuthoringOperation],
    beforeValidate: [normalizeTourProductSlug],
    beforeChange: [enforceSiteAccess, enforceTourProductPublishSite, validateWingSideTourPublication],
  },
  versions: {
    drafts: {
      autosave: {
        interval: 100,
      },
      // Do not auto-create an empty draft before a multi-site operator can choose a site.
      validate: true,
      schedulePublish: true,
    },
    maxPerDoc: 50,
  },
}
