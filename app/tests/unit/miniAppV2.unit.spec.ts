import { afterEach, expect, it, vi } from 'vitest'
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('@/utilities/siteContext', () => ({}))
import { InvalidPreviewCredential, isInternalPreview, type ReadContext } from '@/tours/miniAppV2/context'
import { reviewedImage, reviewedTitle, reviewedText } from '@/tours/miniAppV2/channel'
import { paginate } from '@/tours/miniAppV2/paging'
import { readDepartures } from '@/tours/miniAppV2/schedule'

const ctx = { site: { id: 2, code: 'wings-go' }, preview: false, now: new Date('2026-11-23T00:00:00Z') } as ReadContext
afterEach(() => vi.unstubAllEnvs())

it('requires a valid server credential for priced responses', () => {
  vi.stubEnv('MINI_APP_PREVIEW_TOKEN','a'.repeat(32))
  const url = 'http://localhost?preview=1'
  expect(isInternalPreview(new Request(url))).toBe(false)
  expect(() => isInternalPreview(new Request(url, {headers:{authorization:'Bearer wrong'}}))).toThrow(InvalidPreviewCredential)
  expect(isInternalPreview(new Request(url,{headers:{authorization:'Bearer '+'a'.repeat(32)}}))).toBe(true)
})

it('binds prior title review to the exact tour and content', () => {
  const title = 'DUBAI – MIRACLE GARDEN - ABU DHABI (Emirates 5*)'
  expect(reviewedTitle(ctx,'tour-152',title,'Tuyến khác')).toBe(title)
  expect(reviewedTitle(ctx,'tour-153',title,'Tuyến khác')).toBe('Tour Tuyến khác')
  expect(reviewedTitle(ctx,'tour-152',title + ' · 500 USD','Tuyến khác')).toBe('Tour Tuyến khác')
  expect(reviewedText(ctx,'tour-152','itineraryDays.0.title','500 USD')).toBeNull()
  expect(reviewedImage(ctx,'tour-152','image',{url:'/media/promo.jpg',alt:'500 USD'})).toBeNull()
})

it('invalidates a stale cursor when an item disappears or the filters change', () => {
  const p = new URLSearchParams({limit:'1'})
  const page = paginate([3,8,5],['3','8','5'],p,'public')
  p.set('cursor',page.nextCursor!)
  expect(paginate([3,8,5],['3','8','5'],p,'public').items).toEqual([8])
  expect(() => paginate([8,5],['8','5'],p,'public')).toThrow()
  p.set('market','japan')
  expect(() => paginate([3,8,5],['3','8','5'],p,'public')).toThrow()
})

it('applies all predicates to a departure and preserves distinct same-day IDs in both views',async () => {
  const product = {id:2,_status:'published',site:2,wrapperPage:8,slug:'kyoto',title:'Kyoto',market:'japan'}
  const schedules = [
    ['3','2026-11-30T17:05:00Z','VJ'], ['4','2026-12-31T17:05:00Z','VN'], ['5','2026-11-30T22:00:00Z','VJ'],
  ].map(([id, departureDate, airline]) => ({id, departureDate, airline, tourProduct:product, site:2}))
  const find = vi.fn(async ({collection}: {collection:string}) => ({docs:collection==='pages' ? [{id:8,pathname:'/tour/kyoto'}] : schedules}))
  const fixture = {...ctx, payload:{find} as unknown as ReadContext['payload']}
  const query = new URLSearchParams({month:'2026-12',airline:'VN'})
  expect((await readDepartures(fixture,query)).items).toHaveLength(0)
  query.set('airline','VJ')
  query.set('q','nhat ban')
  query.set('status','quote')
  query.set('departureDate','2026-12-01')
  const dated = await readDepartures(fixture,query)
  expect(dated.items.map(item=>'id' in item && item.id)).toEqual(['3','5'])
  query.set('view','tour')
  const grouped = await readDepartures(fixture,query)
  expect(grouped.total).toBe(1)
  expect(grouped.items[0]).toMatchObject({departures:[{id:'3'},{id:'5'}]})
  expect(JSON.stringify(grouped)).not.toContain('"price"')
})
