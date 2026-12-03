import type { Page } from '@/payload-types'
import { tourAuthoringRelationID } from '@/utilities/tourAuthoring'

type Match = Pick<Page, 'id' | 'site' | 'parentPage' | 'pathname' | 'title' | '_status'>

export type WrapperMatch = {
  pages: Match[]
  reusable?: Match
  message: string
}

export async function findWingSideWrapper(
  siteID: number, parentID: number, slug: string, locale: string,
  tourID: string | number | undefined | null, signal: AbortSignal,
): Promise<WrapperMatch | null> {
  const pathname = `/tour/${slug}`
  async function search<T>(collection: string, draft: boolean, filters: Record<string, string>, fields: string[]) {
    const query = new URLSearchParams({
      depth: '0', draft: String(draft), locale, 'fallback-locale': 'none', limit: '10',
      'where[site][equals]': String(siteID), ...filters,
    })
    if (!draft) query.set('where[_status][equals]', 'published')
    for (const field of fields) query.set(`select[${field}]`, 'true')
    const response = await fetch(`/api/${collection}?${query}`, { credentials: 'same-origin', cache: 'no-store', signal })
    if (!response.ok) throw new Error('Không kiểm tra được URL của tour. Hãy thử lại.')
    const { docs } = await response.json() as { docs: T[] }
    return docs
  }

  const [latest, published] = await Promise.all([true, false].map(draft =>
    search<Match>('pages', draft, { 'where[pathname][equals]': pathname }, ['site', 'parentPage', 'pathname', 'title', '_status']),
  ))
  const matches = new Map<number, Match>()
  for (const page of [...published, ...latest]) {
    if (String(tourAuthoringRelationID(page.site)) !== String(siteID) || page.pathname !== pathname) {
      throw new Error('Không xác nhận được Site và URL của trang. Hãy tải lại và thử lại.')
    }
    matches.set(page.id, page)
  }
  const pages = [...matches.values()]
  if (pages.length > 1) {
    return { pages, message: 'Nhiều trang cùng dùng URL này. Mở các trang bên dưới để đối chiếu và xử lý đường dẫn trùng trước khi liên kết.' }
  }
  const page = pages[0]
  if (page && (!latest.some(item => item.id === page.id) || tourAuthoringRelationID(page.parentPage) !== parentID)) {
    return { pages, message: 'URL này thuộc một trang có bản nháp khác đường dẫn hoặc khác trang cha. Hãy kiểm tra trang trước khi tiếp tục.' }
  }

  const filter: Record<string, string> = page ? {
    'where[or][0][slug][equals]': slug,
    'where[or][1][wrapperPage][equals]': String(page.id),
  } : { 'where[slug][equals]': slug }
  if (tourID != null && tourID !== 'create') filter['where[id][not_equals]'] = String(tourID)
  const owners = await Promise.all([true, false].map(draft => search<{ id: number }>('tour-products', draft, filter, ['id'])))
  if (owners.some(docs => docs.length > 0)) {
    return { pages, message: 'Một tour khác đang dùng đường dẫn hoặc trang này. Hãy kiểm tra tour đó hoặc chọn đường dẫn khác.' }
  }
  return page ? { pages, reusable: page, message: 'Đã có trang đúng URL của tour. Bạn có thể dùng lại trang này.' } : null
}
