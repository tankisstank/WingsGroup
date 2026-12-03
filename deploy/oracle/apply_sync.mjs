import assert from 'node:assert/strict'
import { getPayload, createLocalReq } from 'payload'
import config from '@/payload.config'

const payload = await getPayload({ config })

const BRAND_UPDATES = {
  wingsgo: {
    description: {
      vi: 'Hành trình nước ngoài chọn lọc, lịch khởi hành định kỳ và dịch vụ tư vấn visa, thủ tục trọn gói trước chuyến đi.',
      en: 'Curated outbound retail tours, regular departure schedules and comprehensive visa support.',
    },
    path: '/gioi-thieu-wingsgo',
  },
  'wing-side': {
    description: {
      vi: 'Hành trình Việt Nam được thiết kế theo nhịp đi riêng, trải nghiệm bản địa sâu sắc và kỳ nghỉ riêng tư cho gia đình.',
      en: 'Tailor-made Vietnam journeys shaped around local culture, private family groups and immersive experiences.',
    },
    path: '/gioi-thieu-wingside',
  },
  wingspass: {
    description: {
      vi: 'Dịch vụ đón tiễn tại sân bay, hỗ trợ thủ tục hàng không nhanh chóng và Fast Track tiện lợi.',
      en: 'Airport touchpoints, arrival support, VIP reception and Fast Track clearance upon request.',
    },
    path: '/gioi-thieu-wingspass',
  },
  wingsplus: {
    description: {
      vi: 'Hành trình riêng, Company Trip, MICE và các chương trình thiết kế theo yêu cầu.',
      en: 'Private journeys, Company Trips, MICE and programmes designed around your needs.',
    },
    path: '/gioi-thieu-wingsplus',
  },
  wingscare: {
    description: {
      vi: 'Tư vấn bảo hiểm du lịch, hỗ trợ khẩn cấp 24/7 và chăm sóc khách hàng toàn diện suốt chuyến đi.',
      en: 'Travel care, insurance guidance and responsive 24/7 assistance across every stage of travel.',
    },
    path: '/gioi-thieu-wingscare',
  },
}

const updateEcosystemBlock = (layout, locale) => {
  return layout.map((block) => {
    if (block.blockType !== 'wingsGroupEcosystem') return block
    const updatedProfiles = (block.profiles || []).map((profile) => {
      const update = BRAND_UPDATES[profile.brandKey]
      if (!update) return profile
      return {
        ...profile,
        description: update.description[locale],
        cta: {
          ...profile.cta,
          state: 'approved-deep-link',
          label: locale === 'vi' ? 'Xem giới thiệu' : 'View introduction',
          url: `https://wingsgroup.vn${locale === 'vi' ? '' : '/en'}${update.path}`,
        },
      }
    })
    return {
      ...block,
      profiles: updatedProfiles,
    }
  })
}

try {
  const admin = (
    await payload.find({
      collection: 'users',
      depth: 0,
      limit: 1,
      where: { role: { equals: 'super-admin' } },
    })
  ).docs[0]
  assert(admin, 'Super admin user required')
  const req = await createLocalReq({ user: admin }, payload)

  for (const pageID of [191, 181]) {
    for (const locale of ['vi', 'en']) {
      const doc = await payload.findByID({
        collection: 'pages',
        id: pageID,
        depth: 0,
        locale,
        req,
      })
      const newLayout = updateEcosystemBlock(doc.layout, locale)
      console.log(`Updating page ${pageID} locale ${locale}...`)
      await payload.update({
        collection: 'pages',
        id: pageID,
        locale,
        req,
        draft: false,
        overrideAccess: false,
        context: { disableRevalidate: true },
        data: {
          _status: 'published',
          layout: newLayout,
        },
      })
    }
  }

  console.log('==> Verification after update:')
  for (const pageID of [191, 181]) {
    const doc = await payload.findByID({
      collection: 'pages',
      id: pageID,
      depth: 0,
      locale: 'vi',
    })
    const eco = doc.layout.find((b) => b.blockType === 'wingsGroupEcosystem')
    console.log(`Page ${pageID} VI:`, JSON.stringify(eco.profiles.map(p => ({ brand: p.brandKey, url: p.cta ? p.cta.url : null })), null, 2))
  }
} finally {
  await payload.destroy()
}
