export type PublicTourLegacyRoute = {
  from: string
  productID: number
  sourceWrapperID?: number
  target: string
  targetWrapperID?: number
}

// Audited from sync-legacy-tour-slugs.sql (2026-10-08) and the readonly PG inventory.
// A row is only usable after the live redirect and published target identity are rechecked.
const LEGACY_ROUTES: readonly PublicTourLegacyRoute[] = [
  { from: '/tour/tour-du-lch-wingsgo-vip-1789743755217', productID: 110, target: '/tour/tour-du-lich-wingsgo-vip-1789743755217' },
  { from: '/tour/tour-du-lch-wingsgo-vip-1789744001298', productID: 111, sourceWrapperID: 319, target: '/tour/tour-du-lich-wingsgo-vip', targetWrapperID: 319 },
  { from: '/tour/hn-seoul-nami-everland-haitao', productID: 112, sourceWrapperID: 316, target: '/tour/ha-noi-seoul-nami-everland-hai-tao-vj', targetWrapperID: 316 },
  { from: '/tour/tour-thng-hi---hng-chu----trn-vip-287588', productID: 113, sourceWrapperID: 315, target: '/tour/tour-thuong-hai-hang-chau-o-tran-vip-287588', targetWrapperID: 315 },
  { from: '/tour/h-ni-osaka-kobe-kyoto-ni-ph-s-tokyo', productID: 117, sourceWrapperID: 320, target: '/tour/ha-noi-osaka-kobe-kyoto-nui-phu-si-tokyo-vj', targetWrapperID: 320 },
  { from: '/tour/khm-ph-ma-thu-nht-bn-ma-p-nht-trong-nm-h-ni-osaka-kobe-kyoto-ni-ph-s-tokyo', productID: 118, sourceWrapperID: 321, target: '/tour/ha-noi-osaka-kobe-kyoto-nui-phu-si-tokyo-vna', targetWrapperID: 321 },
  { from: '/tour/tour-6n5-osaka-kobe-kyoto-ni-ph-s-tokyo-kix-nrt', productID: 119, sourceWrapperID: 322, target: '/tour/tour-6n5d-osaka-kobe-kyoto-nui-phu-si-tokyo-kix-nrt', targetWrapperID: 322 },
  { from: '/tour/h-ni-seoul-nami-everland-th-vin-sch-hi-to-lng-c-namsan', productID: 120, sourceWrapperID: 323, target: '/tour/ha-noi-seoul-nami-everland-thu-vien-sach-hai-tao-lang-co-namsan-vna', targetWrapperID: 323 },
  { from: '/tour/h-ni-seoul-nami-everland-th-vin-sch-hi-to-vna', productID: 121, sourceWrapperID: 324, target: '/tour/ha-noi-seoul-nami-everland-thu-vien-sach-hai-tao-7c', targetWrapperID: 324 },
  { from: '/tour/h-ni-busan-seoul-o-nami-incheon-i-ph-cho-hi-u-n-vj', productID: 122, sourceWrapperID: 325, target: '/tour/ha-noi-busan-seoul-dao-nami-incheon-di-pha-cho-hai-au-an-vj', targetWrapperID: 325 },
  { from: '/tour/nagoya-kyoto-lng-c-shirakawa-go-matsumoto-fujimt-tokyo-vna', productID: 123, sourceWrapperID: 326, target: '/tour/nagoya-kyoto-lang-co-shirakawa-go-matsumoto-fuji-mt-tokyo-vna', targetWrapperID: 326 },
  { from: '/tour/h-ni-busan-gyeongju-seoul-o-nami-tu-in-ven-bin-haeundae-c-hng-muhly-lng-vn-ha-huinnyeoul', productID: 124, sourceWrapperID: 327, target: '/tour/ha-noi-busan-gyeongju-seoul-dao-nami-tau-dien-ven-bien-haeundae-co-hong-muhly-lang-van-hoa-huinnyeoul-vna', targetWrapperID: 365 },
  { from: '/tour/h-ni-seoul-jeju-nami-c-hng-du-thuyn-jeju-sauna-7c', productID: 125, sourceWrapperID: 329, target: '/tour/ha-noi-seoul-jeju-nami-co-hong-du-thuyen-jeju-sauna-7c', targetWrapperID: 367 },
  { from: '/tour/tokyo-ni-ph-s-nagoya-kyoto-osaka-vna', productID: 126, sourceWrapperID: 328, target: '/tour/tokyo-nui-phu-si-nagoya-kyoto-osaka-vna', targetWrapperID: 328 },
  { from: '/tour/seoul-nami-lotte-world-trt-tuyt-hi-du', productID: 127, sourceWrapperID: 331, target: '/tour/ha-noi-seoul-nami-lotte-world-truot-tuyet-hai-dau-thu-vien-sach-vna-bay-trua-ve-toi', targetWrapperID: 331 },
  { from: '/tour/hokkaido-asahikawa-sapporo-noboribetsu-ngm-l-vng-ma-thu-nh', productID: 128, sourceWrapperID: 330, target: '/tour/hokkaido-asahikawa-sapporo-noboribetsu-ngam-la-vang-mua-thu-nh', targetWrapperID: 330 },
  { from: '/tour/n-nm-mi-ti-nht-bn-tokyo-ni-ph-s-kyoto-osaka-trt-tuyt-vna', productID: 129, sourceWrapperID: 332, target: '/tour/don-nam-moi-tai-nhat-ban-tokyo-nui-phu-si-kyoto-osaka-truot-tuyet-vna', targetWrapperID: 332 },
  { from: '/tour/h-ni--seoul--nami--lotte-world--trt-tuyt--hi-du--th-vin-sch-vna---bay-ti-v-ti', productID: 130, sourceWrapperID: 333, target: '/tour/ha-noi-seoul-nami-lotte-world-truot-tuyet-hai-dau-thu-vien-sach-vna-bay-toi-ve-toi', targetWrapperID: 333 },
  { from: '/tour/h-ni--seoul--jeju--tri-nghim-sauna--trt-tuyt-elysian--hi-qut-7c', productID: 131, target: '/tour/ha-noi-seoul-jeju-trai-nghiem-sauna-truot-tuyet-elysian-hai-quyt-7c' },
  { from: '/tour/h-ni--busan--seoul--trt-tuyt--incheon--tu-in-ven-bin', productID: 132, sourceWrapperID: 334, target: '/tour/ha-noi-busan-seoul-truot-tuyet-incheon-tau-dien-ven-bien-vj', targetWrapperID: 334 },
  { from: '/tour/h-ni--busan--gyeongju--seoul--tu-in--trt-tuyt-elysian--lng-c-eunpyeong-vna', productID: 134, sourceWrapperID: 336, target: '/tour/ha-noi-busan-gyeongju-seoul-tau-dien-truot-tuyet-elysian-lang-co-eunpyeong-vna', targetWrapperID: 336 },
  { from: '/tour/n-tt-inh-mi-ti-nht-bn-2027-nagoya--kyoto--lng-c-shirakawago--takayama--ni-ph-s--tokyo--ngm-hoa-anh-o-n-sm-vna', productID: 135, sourceWrapperID: 337, target: '/tour/don-tet-dinh-mui-tai-nhat-ban-2027-nagoya-kyoto-lang-co-shirakawago-takayama-nui-phu-si-tokyo-ngam-hoa-anh-dao-no-som-vna', targetWrapperID: 337 },
]

export const getPublicTourLegacyRoute = (from: string): PublicTourLegacyRoute | null =>
  LEGACY_ROUTES.find((route) => route.from === from) || null

export const publicTourLegacyRoutes = LEGACY_ROUTES
