import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const curationState = vi.hoisted(() => ({
  setValue: vi.fn(),
  value: [10, 20, 30, 40, 50, 60] as number[],
  locale: 'vi',
  site: 1,
}))

vi.mock('@payloadcms/ui', () => ({
  useField: () => ({
    setValue: curationState.setValue,
    value: curationState.value,
    showError: false,
  }),
  useDocumentInfo: () => ({ data: { site: curationState.site } }),
  useLocale: () => ({ code: curationState.locale }),
  useFormFields: () => curationState.site,
  FieldLabel: ({ label }: { label: string }) => <label>{label}</label>,
  FieldError: () => null,
}))

vi.mock('@/components/SiteLink', () => ({
  SiteLink: ({ children, ...props }: React.ComponentProps<'a'>) => <a {...props}>{children}</a>,
}))

import FeaturedToursCurationField from '@/components/WingsGoTourCuration/FeaturedToursCurationField'
import { LiveSimulatorPreview } from '@/components/WingsGoTourCuration/LiveSimulatorPreview'
import { mapWingsGoCurationPreview, resolveWingsGoCurationPreview } from '@/tours/wingsGoCurationPreview'

const ids = [10, 20, 30, 40, 50, 60]
const product = (id: number) => ({
  id,
  site: 1,
  title: `Tour ${id}`,
  slug: `tour-${id}`,
  market: 'korea',
  durationDays: 5,
  durationNights: 4,
  _status: 'published',
  heroMedia: { url: `/media/tour-${id}.jpg`, site: 1 },
  wrapperPage: { id: id + 100, site: 1, title: `Tour ${id}`, _status: 'published', pathname: `/tour/tour-${id}` },
  editorialBadges: [
    { kind: 'hot', label: { vi: 'Bán chạy', en: 'Popular' } },
    { kind: 'vip', label: 'VIP' },
  ],
})
const departure = (id: number) => ({
  id: id + 200,
  site: 1,
  tourProduct: id,
  _status: 'published',
  departureDate: '2099-12-01T00:00:00Z',
  airline: 'VJ',
  priceFrom: 15000000,
  originalPrice: 17000000,
  currency: 'VND',
  commerceVerified: true,
  promoLabel: 'Early bird',
})
const previewTours = () => mapWingsGoCurationPreview({
  ids,
  products: ids.map(product),
  departures: ids.map(departure),
  locale: 'en',
  now: new Date('2026-11-05T00:00:00Z'),
  siteID: 1,
})
const response = (docs: unknown[]) => ({ ok: true, json: async () => ({ docs, hasNextPage: false }) })
const createFetch = () => vi.fn(async (url: string) => {
  if (url.startsWith('/api/sites/')) {
    return { ok: true, json: async () => ({ id: curationState.site, code: 'wings-go' }) }
  }
  if (url.startsWith('/api/tour-products?')) return response(ids.map(product))
  if (url.startsWith('/api/pages?')) return response(ids.map((id) => product(id).wrapperPage))
  return response(ids.map(departure))
})

beforeEach(() => {
  curationState.value = [...ids]
  curationState.setValue.mockImplementation((value: number[]) => {
    curationState.value = value
  })
  curationState.locale = 'vi'
  curationState.site = 1
})
afterEach(() => {
  cleanup()
  curationState.setValue.mockClear()
  vi.unstubAllGlobals()
})

describe('FeaturedToursCurationField', () => {
  it('hydrates same-site localized DTOs and reorders across Hero/catalog without refetching', async () => {
    const fetchMock = createFetch()
    vi.stubGlobal('fetch', fetchMock)
    const { rerender } = render(<FeaturedToursCurationField path="featuredTours" />)
    await waitFor(() => expect(screen.getByTestId('sim-hero-card-10').querySelector('article')).toBeTruthy())
    for (const [url] of fetchMock.mock.calls.filter(([url]) => !url.startsWith('/api/sites/'))) {
      const params = new URL(url, 'http://localhost').searchParams
      expect(params.get('locale')).toBe('vi')
      expect(params.get('where[site][equals]')).toBe('1')
      expect(params.get('fallback-locale')).toBe('none')
      expect(Number(params.get('limit'))).toBeLessThanOrEqual(200)
    }
    const productURL = fetchMock.mock.calls.find(([url]) => url.includes('tour-products'))![0]
    const productParams = new URL(productURL, 'http://localhost').searchParams
    expect(productParams.get('populate[pages][site]')).toBe('true')
    expect(productParams.get('where[id][in]')).toBeNull()
    expect(productParams.get('limit')).toBe('200')
    expect(screen.getByTestId('sim-hero-card-10').querySelector('.wingsgo-hero-mosaic__tile--main')).toBeTruthy()
    fireEvent.click(screen.getAllByTitle('Di chuyển xuống dưới')[2])
    expect(curationState.setValue).toHaveBeenLastCalledWith([10, 20, 40, 30, 50, 60])
    expect(screen.getByTestId('sim-hero-card-40').querySelector('article')).toBeTruthy()
    expect(screen.getByTestId('sim-catalog-card-30').querySelector('article > a.flex')).toBeTruthy()
    curationState.value = [10, 20, 40, 30, 50, 60]
    rerender(<FeaturedToursCurationField path="featuredTours" />)
    expect(fetchMock).toHaveBeenCalledTimes(4)
    fireEvent.click(screen.getAllByTitle('Di chuyển xuống dưới')[0])
    expect(screen.getByTestId('sim-hero-card-20').querySelector('.wingsgo-hero-mosaic__tile--main')).toBeTruthy()
    expect(screen.getByTestId('sim-hero-card-10').querySelector('.wingsgo-hero-mosaic__tile--main')).toBeNull()
    fireEvent.click(screen.getAllByTitle('Gỡ khỏi danh sách tour nổi bật')[5])
    expect(curationState.setValue).toHaveBeenLastCalledWith([20, 10, 40, 30, 50])
  })

  it('keeps the picker available with empty curation and previews inventory fallback', async () => {
    curationState.value = []
    vi.stubGlobal('fetch', createFetch())
    render(<FeaturedToursCurationField path="featuredTours" />)
    await waitFor(() => expect(screen.getByTestId('sim-hero-card-10')).toBeTruthy())
    fireEvent.click(screen.getByTestId('btn-add-curated-tour'))
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('keeps untranslated tours out of the EN simulator without refetching VI', async () => {
    curationState.locale = 'en'
    curationState.value = [10]
    const fetchMock = vi.fn(async (url: string) => {
      if (url.startsWith('/api/sites/')) return { ok: true, json: async () => ({ id: 1, code: 'wings-go' }) }
      if (url.startsWith('/api/pages?')) return response([product(10).wrapperPage])
      if (url.includes('tour-products')) {
        const locale = new URL(url, 'http://localhost').searchParams.get('locale')
        return response([{ ...product(10), title: locale === 'en' ? null : 'Nội dung tour Việt', editorialBadges: locale === 'en' ? [] : [{ kind: 'vip', label: 'Nhãn Việt' }] }])
      }
      return response([departure(10)])
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<FeaturedToursCurationField path="featuredTours" />)
    await waitFor(() => expect(screen.getByText('WingsGo live preview')).toBeTruthy())
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4))
    const preview = screen.getByTestId('live-simulator-panel')
    expect(within(preview).queryByText('Nội dung tour Việt')).toBeNull()
    expect(within(preview).queryByText('Nhãn Việt')).toBeNull()
    expect(preview.querySelector('[data-editorial-stickers]')).toBeNull()
    expect(preview.querySelector('a[href="/en/tour/tour-10"]')).toBeNull()
    expect(fetchMock.mock.calls.every(([url]) => !url.includes('locale=vi'))).toBe(true)
  })

  it('cancels stale locale hydration and renders the new CMS locale', async () => {
    curationState.value = [10]
    let staleResolve: (value: ReturnType<typeof response>) => void = () => undefined
    let staleSignal: AbortSignal | null = null
    const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
      if (url.startsWith('/api/sites/')) return { ok: true, json: async () => ({ id: 1, code: 'wings-go' }) }
      if (url.startsWith('/api/pages?')) return response([product(10).wrapperPage])
      if (url.includes('tour-products') && new URL(url, 'http://localhost').searchParams.get('locale') === 'vi') {
        staleSignal = options?.signal as AbortSignal
        return new Promise<ReturnType<typeof response>>((resolve) => { staleResolve = resolve })
      }
      return url.includes('tour-products') ? response([product(10)]) : response([departure(10)])
    })
    vi.stubGlobal('fetch', fetchMock)
    const { rerender } = render(<FeaturedToursCurationField path="featuredTours" />)
    await waitFor(() => expect(staleSignal).toBeTruthy())
    curationState.locale = 'en'
    rerender(<FeaturedToursCurationField path="featuredTours" />)
    await waitFor(() => expect(screen.getByText('WingsGo live preview')).toBeTruthy())
    await waitFor(() => expect(screen.getByTestId('sim-hero-card-10').querySelector('article')).toBeTruthy())
    expect(staleSignal!.aborted).toBe(true)
    staleResolve(response([{ ...product(10), title: 'STALE' }]))
    await waitFor(() => expect(screen.queryByText('STALE')).toBeNull())
    expect(screen.getByTestId('simulator-viewport').getAttribute('lang')).toBe('en')
  })

  it.each([
    { ok: false, status: 403, json: async () => ({}) },
    { ok: true, json: async () => ({ docs: [], hasNextPage: true }) },
  ])('surfaces failed or truncated hydration and does not invent cards', async (failed) => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => url.startsWith('/api/sites/')
      ? { ok: true, json: async () => ({ id: 1, code: 'wings-go' }) }
      : failed))
    render(<FeaturedToursCurationField path="featuredTours" />)
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy())
    expect(screen.queryByTestId('sim-hero-card-10')).toBeNull()
    expect(curationState.setValue).not.toHaveBeenCalled()
  })

  it('retains an expired selection on the board but promotes valid Hero and adds unselected fallback', async () => {
    const inventoryIDs = [...ids, 70]
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.startsWith('/api/sites/')) return { ok: true, json: async () => ({ id: 1, code: 'wings-go' }) }
      if (url.startsWith('/api/pages?')) return response(inventoryIDs.map((id) => product(id).wrapperPage))
      if (url.startsWith('/api/tour-products?')) return response(inventoryIDs.map(product))
      return response(inventoryIDs.map((id) => ({ ...departure(id), departureDate: id === 10 ? '2020-01-01' : '2099-12-01' })))
    }))
    render(<FeaturedToursCurationField path="featuredTours" />)
    await waitFor(() => expect(screen.getByTestId('sim-catalog-card-70')).toBeTruthy())
    expect(screen.queryByTestId('sim-hero-card-10')).toBeNull()
    expect(Array.from(document.querySelectorAll('.sim-public-hero [data-slot]')).map((node) => node.getAttribute('data-testid')))
      .toEqual(['sim-hero-card-20', 'sim-hero-card-30', 'sim-hero-card-40'])
    expect(screen.getByText('Tour 10: Thiếu lịch khởi hành tương lai')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Gỡ tour Tour 10' })).toBeTruthy()
    expect(curationState.setValue).not.toHaveBeenCalled()
  })
})

describe('LiveSimulatorPreview', () => {
  it('fits the simulated viewport inside a narrow editor column and disconnects on unmount', () => {
    let resize: ResizeObserverCallback = () => undefined
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: ResizeObserverCallback) { resize = callback }
      observe() {}
      disconnect = disconnect
    })
    const { unmount } = render(<LiveSimulatorPreview tours={previewTours()} />)
    act(() => resize([{ contentRect: { width: 288 } }] as ResizeObserverEntry[], {} as ResizeObserver))
    expect(screen.getByTestId('simulator-viewport').style.zoom).toBe('0.2')
    fireEvent.click(screen.getByRole('button', { name: 'mobile 390px' }))
    expect(Number(screen.getByTestId('simulator-viewport').style.zoom)).toBeCloseTo(288 / 390)
    unmount()
    expect(disconnect).toHaveBeenCalledOnce()
  })

  it('uses public Hero and wide cards including actual promotions and editorial badges', () => {
    render(<LiveSimulatorPreview tours={previewTours()} locale="en" />)
    const main = screen.getByTestId('sim-hero-card-10')
    expect(main.querySelector('.wingsgo-hero-mosaic__tile--main.hot-rainbow-card')).toBeTruthy()
    expect(within(main).getByText('VIP')).toBeTruthy()
    expect(within(main).getByText('Early bird')).toBeTruthy()
    expect(main.querySelector('del')).toBeTruthy()
    expect(main.querySelector('a')?.getAttribute('href')).toBe('/en/tour/tour-10')
    expect(screen.getByTestId('sim-hero-card-20').querySelector('.wingsgo-hero-mosaic__tile--main')).toBeNull()
    const wide = screen.getByTestId('sim-catalog-card-40')
    expect(within(wide).getByText('Next departure')).toBeTruthy()
    expect(wide.querySelector('article > a.flex')).toBeTruthy()
    expect(screen.getByTestId('simulator-viewport').style.width).toBe('1440px')
    fireEvent.click(screen.getByRole('button', { name: 'mobile 390px' }))
    expect(screen.getByTestId('simulator-viewport').style.width).toBe('390px')
    expect(screen.getByRole('button', { name: 'mobile 390px' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'tablet 768px' }))
    expect(screen.getByTestId('simulator-viewport').style.width).toBe('768px')
  })

  it('omits invalid selections and avoids invented price or epoch dates', () => {
    const tours = resolveWingsGoCurationPreview({
      ids: [10, 20], products: [product(10), product(20)],
      departures: [{ ...departure(20), commerceVerified: false }],
      locale: 'en', now: new Date('2026-11-05'), siteID: 1,
    })
    render(<LiveSimulatorPreview tours={tours} locale="en" />)
    expect(screen.queryByTestId('sim-hero-card-10')).toBeNull()
    expect(screen.getByText('Missing verified price — contact us')).toBeTruthy()
    expect(screen.getByTestId('sim-hero-card-20').getAttribute('data-slot')).toBe('1')
    expect(document.body.textContent).not.toContain('1970')
    expect(document.body.textContent).not.toContain('15.000.000')
    expect(document.querySelector('del')).toBeNull()
  })

  it.each([1, 2])('passes public sparse Hero layout props for %i cards at desktop and mobile widths', (count) => {
    render(<LiveSimulatorPreview tours={previewTours().slice(0, count)} locale="en" />)
    for (const [device, width] of [['desktop', '1440'], ['mobile', '390']]) {
      fireEvent.click(screen.getByRole('button', { name: `${device} ${width}px` }))
      expect(screen.getByTestId('simulator-viewport').style.width).toBe(`${width}px`)
      const main = screen.getByTestId('sim-hero-card-10')
      expect(Boolean(main.querySelector('.wingsgo-hero-mosaic__tile--single'))).toBe(count === 1)
      expect(main.classList.contains('sim-public-slot--single')).toBe(count === 1)
      if (count === 2) {
        const side = screen.getByTestId('sim-hero-card-20')
        expect(side.classList.contains('sim-public-slot--tall')).toBe(true)
        expect(side.querySelector('article')?.style.gridRow).toBe('span 2')
      }
    }
  })
})
