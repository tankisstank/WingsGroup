import type { CollectionConfig } from 'payload'
import type { Site } from '@/payload-types'

import { contentCreateAccess } from '@/access/roles'
import { enforceSiteAccess, siteManagerScopedAccess, siteScopedAccess, siteScopedOrPublished } from '@/access/siteScope'
import { Archive } from '../../blocks/ArchiveBlock/config'
import { CallToAction } from '../../blocks/CallToAction/config'
import { Content } from '../../blocks/Content/config'
import { FAQ } from '../../blocks/FAQ/config'
import { FeatureGrid } from '../../blocks/FeatureGrid/config'
import { FormBlock } from '../../blocks/Form/config'
import { InfoStrip } from '../../blocks/InfoStrip/config'
import { MediaBlock } from '../../blocks/MediaBlock/config'
import { PricingTable } from '../../blocks/PricingTable/config'
import { Comparison } from '../../blocks/Comparison/config'
import { CredentialsCarousel } from '../../blocks/CredentialsCarousel/config'
import { Stats } from '../../blocks/Stats/config'
import { Testimonial } from '../../blocks/Testimonial/config'
import { WingsGroupEcosystem } from '../../blocks/WingsGroupEcosystem/config'
import { WingsGroupGallery } from '../../blocks/WingsGroupGallery/config'
import { WingsGroupProofArchive } from '../../blocks/WingsGroupProofArchive/config'
import { sameSiteFilterOptions, siteField } from '@/fields/site'
import { wingsSideHiFiTab } from '@/fields/wingsSideHiFi'
import { wingsGroupCorporateRouteField } from '@/fields/wingsGroupCorporateRoute'
import {
  buildWingsGroupPublicPageAccessWhere,
  findTrustedWingsGroupSettingsForAccess,
} from '@/wingsgroup/corporateRoutes'
import { adminGroups, adminLabel } from '@/utilities/adminLabels'
import { hero } from '@/heros/config'
import { slugField } from 'payload'
import { vietnameseSlugify } from '@/utilities/slugify'
import { populatePublishedAt } from '../../hooks/populatePublishedAt'
import { generatePreviewPath } from '../../utilities/generatePreviewPath'
import { revalidateDelete, revalidatePage } from './hooks/revalidatePage'
import { syncPagePathname } from './hooks/syncPagePathname'
import { validateWingSidePagePublication } from './hooks/validateWingSidePagePublication'
import { validateWingsSideHomeCuration } from './hooks/validateWingsSideHomeCuration'
import { validateWingsGoTourCatalog } from './hooks/validateWingsGoTourCatalog'
import { validateWingsGroupV3Governance } from './hooks/validateWingsGroupV3Governance'
import { wingsGoTourCatalogField } from '@/fields/wingsGoTourCatalog'
import { lockTourAuthoringOperation } from '@/tours/authoringLock'

import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'

export const Pages: CollectionConfig<'pages'> = {
  slug: 'pages',
  access: {
    create: contentCreateAccess,
    delete: siteManagerScopedAccess(),
    read: async (args) => {
      const base = await siteScopedOrPublished()(args)
      if (args.req.user || base === false || base === true) return base
      const settings = await findTrustedWingsGroupSettingsForAccess(args.req)
      return {
        and: [base, buildWingsGroupPublicPageAccessWhere(args.req.locale, settings)],
      }
    },
    update: siteScopedAccess(),
  },
  // This config controls what's populated by default when a page is referenced
  // https://payloadcms.com/docs/queries/select#defaultpopulate-collection-config-property
  // Type safe if the collection slug generic is passed to `CollectionConfig` - `CollectionConfig<'pages'>
  defaultPopulate: {
    meta: true,
    pathname: true,
    parentPage: true,
    title: true,
    slug: true,
  },
  admin: {
    components: {
      beforeList: ['@/components/ContentLocaleControl#ContentLocaleListControl'],
      edit: {
        beforeDocumentControls: [
          '@/components/ContentLocaleControl#ContentLocaleCompactDocumentControl',
        ],
      },
    },
    description:
      'Quản lý trang theo site. Editor, site-manager và super-admin có thể sửa, duyệt và publish nội dung khi các publication gate đã sẵn sàng.',
    defaultColumns: ['title', 'site', 'slug', 'updatedAt', 'id'],
    group: adminGroups.content,
    livePreview: {
      url: ({ data, req }) =>
        generatePreviewPath({
          id: data?.id as number | string | null | undefined,
          pathname: data?.pathname,
          slug: data?.slug,
          collection: 'pages',
          req,
          site: data?.site as number | Site | null | undefined,
        }),
    },
    preview: (data, { req }) =>
      generatePreviewPath({
        id: data?.id as number | string | null | undefined,
        pathname: data?.pathname as string | undefined,
        slug: data?.slug as string,
        collection: 'pages',
        req,
        site: data?.site as number | Site | null | undefined,
      }),
    useAsTitle: 'title',
  },
  fields: [
    {
      name: 'editorialGuidance',
      type: 'ui',
      admin: {
        disableListColumn: true,
        components: { Field: '@/components/AdminGuidance/PageEditGuidance' },
      },
    },
    {
      name: 'title',
      admin: { components: { Cell: '@/components/AdminCells/LocalizedTitleCell' } },
      label: 'Tiêu đề',
      type: 'text',
      localized: true,
      required: true,
    },
    siteField(),
    {
      name: 'parentPage',
      label: 'Trang cha',
      type: 'relationship',
      admin: {
        description: 'Chọn trang cha nếu cần hiển thị breadcrumb hoặc nhóm nội dung liên quan.',
        position: 'sidebar',
      },
      filterOptions: sameSiteFilterOptions,
      relationTo: 'pages',
    },
    {
      name: 'pathname',
      label: 'Đường dẫn đầy đủ',
      type: 'text',
      admin: {
        description: 'Tự tính từ trang cha và slug để hỗ trợ URL phân cấp.',
        position: 'sidebar',
        readOnly: true,
      },
      index: true,
    },
    {
      name: 'layoutPresetKey',
      label: 'Preset bố cục nguồn',
      type: 'text',
      admin: {
        description:
          'Ghi nhận preset đã dùng khi tạo trang. Nội dung hiện tại là snapshot và không tự đổi khi preset được cập nhật.',
        position: 'sidebar',
        readOnly: true,
      },
      index: true,
    },
    {
      type: 'tabs',
      tabs: [
        {
          fields: [hero],
          label: 'Hero',
        },
        {
          fields: [
            {
              name: 'layout',
              type: 'blocks',
              blocks: [
                CallToAction,
                Content,
                FeatureGrid,
                InfoStrip,
                PricingTable,
                Stats,
                Testimonial,
                Comparison,
                CredentialsCarousel,
                FAQ,
                MediaBlock,
                Archive,
                FormBlock,
                WingsGroupEcosystem,
                WingsGroupGallery,
                WingsGroupProofArchive,
              ],
              localized: true,
              required: true,
              admin: {
                initCollapsed: true,
                disableListColumn: true,
                disableListFilter: true,
              },
            },
          ],
          label: 'Nội dung',
        },
        {
          name: 'meta',
          label: 'SEO',
          fields: [
            OverviewField({
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
              imagePath: 'meta.image',
            }),
            MetaTitleField({
              hasGenerateFn: true,
            }),
            MetaImageField({
              relationTo: 'media',
            }),

            MetaDescriptionField({}),
            {
              name: 'breadcrumbLabel',
              label: 'Nhãn breadcrumb',
              type: 'text',
              admin: {
                description: 'Tên ngắn hiển thị trong breadcrumb và schema BreadcrumbList.',
              },
              localized: true,
            },
            PreviewField({
              // if the `generateUrl` function is configured
              hasGenerateFn: true,

              // field paths to match the target field for data
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
            }),
          ],
        },
        wingsSideHiFiTab(),
        {
          fields: [wingsGoTourCatalogField],
          label: 'WingsGo tour catalog',
        },
      ],
    },
    {
      name: 'relatedPages',
      label: 'Trang liên quan',
      type: 'relationship',
      admin: {
        description: 'Các trang cùng site được hiển thị bên dưới nội dung để tăng liên kết nội bộ.',
        position: 'sidebar',
      },
      filterOptions: sameSiteFilterOptions,
      hasMany: true,
      relationTo: 'pages',
    },
    {
      name: 'publishedAt',
      label: 'Ngày xuất bản',
      type: 'date',
      admin: {
        position: 'sidebar',
      },
    },
    wingsGroupCorporateRouteField,
    slugField({
      slugify: vietnameseSlugify,
      overrides: (field) => {
        field.fields = field.fields.map((item) => {
          if ('name' in item && item.name === 'slug') {
            return {
              ...item,
              label: 'Đường dẫn',
              localized: false,
              admin: {
                ...item.admin,
                description: 'Phần URL của trang. Chỉ sửa khi thật sự cần đổi đường dẫn.',
              },
            } as typeof item
          }

          if ('name' in item && item.name === 'generateSlug') {
            return {
              ...item,
              label: 'Tự tạo đường dẫn từ tiêu đề',
            } as typeof item
          }

          return item
        }) as typeof field.fields

        return field
      },
    }),
  ],
  labels: {
    plural: adminLabel('Trang', 'Pages'),
    singular: adminLabel('Trang', 'Page'),
  },
  hooks: {
    afterChange: [revalidatePage],
    beforeOperation: [lockTourAuthoringOperation],
    beforeChange: [
      enforceSiteAccess,
      syncPagePathname,
      validateWingSidePagePublication,
      validateWingsGroupV3Governance,
      validateWingsSideHomeCuration,
      validateWingsGoTourCatalog,
      populatePublishedAt,
    ],
    afterDelete: [revalidateDelete],
  },
  versions: {
    drafts: {
      autosave: {
        interval: 100, // We set this interval for optimal live preview
      },
      schedulePublish: true,
    },
    maxPerDoc: 50,
  },
}
