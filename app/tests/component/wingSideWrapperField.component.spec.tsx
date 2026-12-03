import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import type { DocumentEvent, RelationshipFieldClientProps } from 'payload'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const context = vi.hoisted(() => ({
  values: {} as Record<string, unknown>,
  listeners: new Set<() => void>(),
  changes: vi.fn(),
  locale: 'en',
  validation: '',
  relationship: {} as RelationshipFieldClientProps,
  initialData: {} as Record<string, unknown>,
  publishProps: {} as Record<string, unknown>,
  savedPage: {} as Record<string, unknown>,
  mostRecentUpdate: null as DocumentEvent | null,
  pathDrafts: [] as Record<string, unknown>[],
  pathPublished: [] as Record<string, unknown>[],
  otherOwners: [] as { id: number }[],
}))

vi.mock('@payloadcms/ui', () => {
  function useField({ path }: { path: string }) {
    const value = React.useSyncExternalStore(
      React.useCallback((listener: () => void) => {
        context.listeners.add(listener)
        return () => context.listeners.delete(listener)
      }, []),
      () => context.values[path],
    )
    const setValue = React.useCallback((next: unknown) => {
      context.values[path] = next
      context.changes(path, next)
      context.listeners.forEach((listener) => listener())
    }, [path])
    return { value, setValue }
  }
  return {
    useField,
    useLocale: () => ({ code: context.locale }),
    useDocumentInfo: () => ({ id: 203 }),
    useDocumentEvents: () => ({ mostRecentUpdate: context.mostRecentUpdate }),
    RelationshipField: (props: RelationshipFieldClientProps) => {
      context.relationship = props
      const { value, setValue } = useField({ path: props.path })
      return (
        <div>
          <select
            aria-label="Trang tour trên website"
            disabled={props.readOnly}
            onChange={(event) => setValue(event.target.value ? Number(event.target.value) : null)}
            value={String(value || '')}
          >
            <option value="">Chọn trang</option>
            <option value="44">Trang trước đó</option>
            <option value="55">Trang mới</option>
            <option value="66">Trang site khác</option>
          </select>
          {context.validation && <p role="alert">{context.validation}</p>}
        </div>
      )
    },
    Drawer: ({ children }: { children: React.ReactNode }) => <section aria-label="Page drawer" role="dialog">{children}</section>,
    useDocumentDrawer: () => {
      const [isDrawerOpen, setOpen] = React.useState(false)
      const closeDrawer = React.useCallback(() => setOpen(false), [])
      const openDrawer = React.useCallback(() => setOpen(true), [])
      return [null, null, { drawerSlug: 'test-page-drawer', openDrawer, closeDrawer, isDrawerOpen }]
    },
  }
})

vi.mock('@/components/TourAuthoring/WingSidePublishControls', () => ({
  default: (props: Record<string, unknown>) => {
    context.publishProps = props
    return <div aria-label="Publish controls" />
  },
}))

import WingSideWrapperField from '@/components/TourAuthoring/WingSideWrapperField'
import { TourProducts } from '@/collections/TourProducts'
import { createLayoutPresetData } from '@/utilities/layoutPresets'

const site = { id: 3, code: 'wing-side', primaryDomain: 'wingside.vn', defaultLocale: 'vi' }
const parent = { id: 10, site: 3, pathname: '/tour', _status: 'draft' }
const page = {
  id: 44,
  site: 3,
  parentPage: 10,
  title: 'Existing English page',
  pathname: '/tour/legacy-path',
  _status: 'draft',
  updatedAt: '2026-11-26T04:00:00.000Z',
}
const response = (data: unknown, ok = true) => ({ ok, json: async () => data })
const props: RelationshipFieldClientProps = {
  path: 'wrapperPage',
  field: { name: 'wrapperPage', relationTo: 'pages', type: 'relationship', label: 'Trang tour trên website' },
}

function updateFields(values: Record<string, unknown>) {
  act(() => {
    Object.assign(context.values, values)
    context.listeners.forEach((listener) => listener())
  })
}

async function openDrawer() {
  fireEvent.click(await screen.findByRole('button', { name: 'Tạo trang cho tour này' }))
  return screen.findByRole('dialog', { name: 'Page drawer' })
}

beforeEach(() => {
  context.values = { site: 3, title: 'Unsaved English tour', slug: 'ha-long', summary: 'English summary', wrapperPage: null }
  context.locale = 'en'
  context.validation = ''
  context.changes.mockReset()
  context.publishProps = {}
  context.mostRecentUpdate = null
  context.pathDrafts = []
  context.pathPublished = []
  context.otherOwners = []
  context.savedPage = { ...page, id: 55, pathname: '/tour/ha-long' }
  vi.stubGlobal('fetch', vi.fn(async (input: string, options?: RequestInit) => {
    const url = new URL(input, 'http://localhost')
    if (url.pathname === '/api/pages' && options?.method === 'POST') {
      context.initialData = JSON.parse(String(options.body))
      expect(url.searchParams.get('locale')).toBe('en')
      return response({ doc: context.savedPage })
    }
    if (url.pathname === '/api/sites/3') return response(site)
    if (url.pathname === '/api/sites/2') return response({ ...site, id: 2, code: 'wings-go' })
    if (url.pathname === '/api/pages') {
      if (url.searchParams.get('where[pathname][equals]') === '/tour') return response({ docs: [parent] })
      expect(url.searchParams.get('where[site][equals]')).toBe('3')
      if (url.searchParams.get('draft') === 'true') return response({ docs: context.pathDrafts })
      expect(url.searchParams.get('where[_status][equals]')).toBe('published')
      return response({ docs: context.pathPublished })
    }
    if (url.pathname === '/api/tour-products') {
      expect(url.searchParams.get('where[id][not_equals]')).toBe('203')
      return response({ docs: context.otherOwners })
    }
    if (url.pathname === '/api/pages/44') return response(page)
    if (url.pathname === '/api/pages/55') return response(context.savedPage)
    if (url.pathname === '/api/pages/66') return response({ ...page, id: 66, site: 2 })
    throw new Error(`Unexpected request: ${input}`)
  }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('WingSide Page authoring from the Tour form', () => {
  const existing = { ...page, pathname: '/tour/ha-long', _status: 'published' }

  it('offers one existing page once, then links it only after explicit selection', async () => {
    context.pathDrafts = [existing]
    context.pathPublished = [existing]
    render(<WingSideWrapperField {...props} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo trang cho tour này' }))
    const reuse = await screen.findByRole('button', { name: 'Dùng trang #44' })
    expect(screen.getAllByRole('link', { name: /Trang #44/ })).toHaveLength(1)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(context.changes).not.toHaveBeenCalled()
    fireEvent.click(reuse)
    expect(context.changes.mock.calls).toEqual([['wrapperPage', 44]])
  })

  it('shows both pages for an ambiguous URL without offering a third page or assigning either', async () => {
    context.pathDrafts = [{ ...existing, id: 401, _status: 'draft' }, { ...existing, id: 279 }]
    context.pathPublished = [{ ...existing, id: 279 }]
    render(<WingSideWrapperField {...props} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo trang cho tour này' }))
    await screen.findByText(/Nhiều trang cùng dùng URL này/)
    for (const id of [279, 401]) {
      expect(screen.getByRole('link', { name: new RegExp('Trang #' + id) }).getAttribute('href')).toBe(`/admin/collections/pages/${id}?locale=en`)
    }
    expect(screen.queryByRole('button', { name: /Dùng trang/ })).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(context.changes).not.toHaveBeenCalled()
    expect(vi.mocked(fetch).mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('blocks a page already owned by another tour and clears the result on slug change', async () => {
    context.pathDrafts = [existing]
    context.otherOwners = [{ id: 99 }]
    render(<WingSideWrapperField {...props} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo trang cho tour này' }))
    await screen.findByText(/Một tour khác/)
    expect(screen.queryByRole('button', { name: /Dùng trang/ })).toBeNull()
    updateFields({ slug: 'new-path' })
    expect(screen.queryByText(/Một tour khác/)).toBeNull()
    expect(context.changes).not.toHaveBeenCalled()
  })

  it('rechecks a server-reported collision while the drawer was open', async () => {
    render(<WingSideWrapperField {...props} />)
    await openDrawer()
    context.pathDrafts = [existing]
    vi.mocked(fetch).mockResolvedValueOnce({
      status: 409, ok: false, json: async () => ({ errors: [{ data: { code: 'wrapper_path_occupied' } }] }),
    } as Response)
    fireEvent.click(screen.getByRole('button', { name: 'Lưu nháp trang' }))
    await screen.findByRole('button', { name: 'Dùng trang #44' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(context.changes).not.toHaveBeenCalled()
  })

  it('arranges Site, the existing slug field and Page together in the main Tour form', () => {
    const siteIndex = TourProducts.fields.findIndex((field) => 'name' in field && field.name === 'site')
    const [siteField, slugRow, wrapperField] = TourProducts.fields.slice(siteIndex, siteIndex + 3)
    expect(siteField.admin?.position).toBeUndefined()
    expect(slugRow.type).toBe('row')
    expect(slugRow.admin?.position).toBeUndefined()
    if (slugRow.type !== 'row') throw new Error('Expected the native slug row')
    const slugField = slugRow.fields.find((field) => 'name' in field && field.name === 'slug')
    expect(slugField?.admin?.components?.Field).toBe('@/components/TourAuthoring/TourSlugField')
    expect(wrapperField).toMatchObject({ name: 'wrapperPage', type: 'relationship', relationTo: 'pages' })
    expect(wrapperField.admin?.position).toBeUndefined()
    expect(wrapperField.admin?.components?.Field).toBe('@/components/TourAuthoring/WingSideWrapperField')
  })

  it('creates an EN draft from unsaved values and a site-scoped draft Tours parent', async () => {
    render(<WingSideWrapperField {...props} />)
    await openDrawer()
    const preset = createLayoutPresetData('tour-conversion', { title: 'Unsaved English tour', summary: 'English summary' })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu nháp trang' }))
    await waitFor(() => expect(context.publishProps.pageID).toBe(55))
    expect(context.initialData).toMatchObject({
      title: 'Unsaved English tour',
      site: 3,
      parentPage: 10,
      slug: 'ha-long',
      pathname: '/tour/ha-long',
      _status: 'draft',
      generateSlug: false,
      layoutPresetKey: 'tour-conversion',
      hero: preset.hero,
      layout: preset.layout.map((block) => ({ ...block, id: expect.any(String) })),
    })
    const call = vi.mocked(fetch).mock.calls.find(([input]) => String(input).startsWith('/api/pages?'))!
    const query = new URL(String(call[0]), 'http://localhost').searchParams
    expect(Object.fromEntries(query)).toMatchObject({
      draft: 'true', locale: 'en', 'fallback-locale': 'none',
      'where[site][equals]': '3', 'where[pathname][equals]': '/tour',
    })
    expect(context.relationship.field.admin?.allowCreate).toBe(false)
    expect(context.changes.mock.calls).toEqual([['wrapperPage', 55]])
  })

  it('cancels without losing the prior selection or unsaved tour, then saves only the new Page ID', async () => {
    context.values.wrapperPage = 44
    render(<WingSideWrapperField {...props} />)
    await screen.findByLabelText('Publish controls')
    await openDrawer()
    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(context.values.wrapperPage).toBe(44)
    expect(context.changes).not.toHaveBeenCalled()
    updateFields({ title: 'Changed English title' })
    await openDrawer()
    expect((screen.getByLabelText('Tiêu đề trang') as HTMLInputElement).value).toBe('Changed English title')
    fireEvent.click(screen.getByRole('button', { name: 'Lưu nháp trang' }))
    await waitFor(() => expect(context.publishProps.pageID).toBe(55))
    expect(context.changes.mock.calls).toEqual([['wrapperPage', 55]])
    expect(context.values).toMatchObject({ title: 'Changed English title', summary: 'English summary', slug: 'ha-long' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('keeps the relationship selector and passes the loaded draft revision to parent-owned publish controls', async () => {
    render(<WingSideWrapperField {...props} />)
    await screen.findByRole('button', { name: 'Tạo trang cho tour này' })
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '44' } })
    await screen.findByLabelText('Publish controls')
    expect(context.publishProps).toEqual({
      pageID: 44, pageUpdatedAt: page.updatedAt, pathname: '/tour/legacy-path',
      pageStatus: 'draft', siteID: 3, domain: 'wingside.vn', tourSlug: 'ha-long',
    })
    const loadedRequest = vi.mocked(fetch).mock.calls.find(([input]) => String(input).startsWith('/api/pages/44?'))!
    expect(new URL(String(loadedRequest[0]), 'http://localhost').searchParams.get('draft')).toBe('true')
    expect(new URL(String(loadedRequest[0]), 'http://localhost').searchParams.get('locale')).toBe('en')
    updateFields({ slug: 'new-route' })
    expect(context.publishProps.tourSlug).toBe('new-route')
    expect(context.values.wrapperPage).toBe(44)
    expect((screen.getByLabelText('URL sau khi xuất bản') as HTMLInputElement).value).toBe('https://wingside.vn/en/tour/new-route')
    expect((screen.getByLabelText('URL của bản trang đang sửa') as HTMLInputElement).readOnly).toBe(true)
    expect((screen.getByLabelText('URL sau khi xuất bản') as HTMLInputElement).readOnly).toBe(true)
  })

  it('identifies missing site, title and slug before opening the drawer', async () => {
    context.values = { site: null, title: '', slug: '', wrapperPage: null }
    render(<WingSideWrapperField {...props} />)
    expect(screen.getByText('Chọn Site trước khi tạo hoặc chọn trang cho tour.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Tạo trang cho tour này' })).toBeNull()
    updateFields({ site: 3 })
    fireEvent.click(await screen.findByRole('button', { name: 'Tạo trang cho tour này' }))
    expect(screen.getByRole('alert').textContent).toContain('Nhập Tên tour và Đường dẫn tour')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(vi.mocked(fetch).mock.calls.some(([input]) => String(input).startsWith('/api/pages?'))).toBe(false)
  })

  it('clears a stale wrapper immediately when the unsaved Tour changes site', async () => {
    context.values.wrapperPage = 44
    render(<WingSideWrapperField {...props} />)
    await screen.findByLabelText('Publish controls')
    updateFields({ site: 2 })
    expect(context.values.wrapperPage).toBeNull()
    expect(screen.getByText(/Site đã thay đổi/)).toBeTruthy()
    expect(screen.queryByLabelText('Publish controls')).toBeNull()
    await waitFor(() => expect((screen.getByRole('combobox') as HTMLSelectElement).disabled).toBe(false))
    expect(screen.queryByRole('button', { name: 'Tạo trang cho tour này' })).toBeNull()
    expect(context.relationship.field.admin?.allowCreate).toBeUndefined()
  })

  it('blocks an inaccessible or wrong-site Tours parent and allows a retry without changing the Tour', async () => {
    render(<WingSideWrapperField {...props} />)
    await screen.findByRole('button', { name: 'Tạo trang cho tour này' })
    vi.mocked(fetch).mockResolvedValueOnce(response({ docs: [{ ...parent, site: 2 }] }) as Response)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo trang cho tour này' }))
    await screen.findByText(/Cần đúng một trang cha/)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(context.changes).not.toHaveBeenCalled()
    await openDrawer()
  })

  it('does not open a stale drawer when site changes during parent lookup', async () => {
    render(<WingSideWrapperField {...props} />)
    await screen.findByRole('button', { name: 'Tạo trang cho tour này' })
    let resolveParent!: (result: Response) => void
    vi.mocked(fetch).mockImplementationOnce(() => new Promise((resolve) => { resolveParent = resolve }))
    fireEvent.click(screen.getByRole('button', { name: 'Tạo trang cho tour này' }))
    updateFields({ site: 2 })
    await act(async () => resolveParent(response({ docs: [parent] }) as Response))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(context.changes).not.toHaveBeenCalled()
  })

  it('ignores a stale Page response after a newer relationship selection', async () => {
    render(<WingSideWrapperField {...props} />)
    await screen.findByRole('button', { name: 'Tạo trang cho tour này' })
    let resolvePage!: (result: Response) => void
    vi.mocked(fetch).mockImplementationOnce(() => new Promise((resolve) => { resolvePage = resolve }))
    updateFields({ wrapperPage: 44 })
    updateFields({ wrapperPage: 55 })
    await waitFor(() => expect(context.publishProps.pageID).toBe(55))
    await act(async () => resolvePage(response(page) as Response))
    expect(context.publishProps.pageID).toBe(55)
  })

  it('reloads the Page in the new locale without clearing its relationship', async () => {
    context.values.wrapperPage = 44
    const view = render(<WingSideWrapperField {...props} />)
    await screen.findByLabelText('Publish controls')
    context.locale = 'vi'
    view.rerender(<WingSideWrapperField {...props} />)
    await screen.findByLabelText('Publish controls')
    expect(context.values.wrapperPage).toBe(44)
    expect((screen.getByLabelText('URL sau khi xuất bản') as HTMLInputElement).value).toBe('https://wingside.vn/tour/ha-long')
    expect(vi.mocked(fetch).mock.calls.some(([input]) => String(input).includes('locale=vi'))).toBe(true)
  })

  it('preserves relationship validation errors and respects read-only fields', async () => {
    context.validation = 'Trang này đã thuộc tour khác.'
    context.values.wrapperPage = 44
    render(<WingSideWrapperField {...props} readOnly />)
    await screen.findByLabelText('URL của bản trang đang sửa')
    expect(screen.getByRole('alert').textContent).toBe(context.validation)
    expect((screen.getByRole('combobox') as HTMLSelectElement).disabled).toBe(true)
    expect(screen.queryByRole('button', { name: 'Tạo trang cho tour này' })).toBeNull()
    expect(screen.queryByLabelText('Publish controls')).toBeNull()
    expect(context.changes).not.toHaveBeenCalled()
  })

  it('refreshes the selected Page revision after a native relationship drawer edit', async () => {
    context.values.wrapperPage = 44
    const view = render(<WingSideWrapperField {...props} />)
    await screen.findByLabelText('Publish controls')
    const updatedAt = '2026-11-26T06:00:00.000Z'
    vi.mocked(fetch).mockResolvedValueOnce(response({ ...page, updatedAt }) as Response)
    context.mostRecentUpdate = {
      entitySlug: 'pages',
      id: 44,
      operation: 'update',
      updatedAt,
      doc: { id: 44 },
    }
    view.rerender(<WingSideWrapperField {...props} />)
    await waitFor(() => expect(context.publishProps.pageUpdatedAt).toBe(updatedAt))
    expect(context.values.wrapperPage).toBe(44)
  })

  it('rejects a wrong-site selection with a visible warning rather than enabling publication', async () => {
    render(<WingSideWrapperField {...props} />)
    await screen.findByRole('button', { name: 'Tạo trang cho tour này' })
    updateFields({ wrapperPage: 66 })
    await waitFor(() => expect(context.values.wrapperPage).toBeNull())
    expect(screen.getByRole('alert').textContent).toContain('không thuộc Site hiện tại')
    expect(screen.queryByLabelText('Publish controls')).toBeNull()
  })

  it('does not replace a prior selection when the drawer saves a Page under another site', async () => {
    context.values.wrapperPage = 44
    context.savedPage = { ...page, id: 66, site: 2 }
    render(<WingSideWrapperField {...props} />)
    await openDrawer()
    fireEvent.click(screen.getByRole('button', { name: 'Lưu nháp trang' }))
    expect(context.values.wrapperPage).toBe(44)
    expect(context.changes).not.toHaveBeenCalled()
    expect((await screen.findByRole('alert')).textContent).toContain('Lựa chọn trang trước đó được giữ nguyên')
  })

  it('reports a Page read failure without clearing the selection and retries on demand', async () => {
    render(<WingSideWrapperField {...props} />)
    await screen.findByRole('button', { name: 'Tạo trang cho tour này' })
    vi.mocked(fetch).mockResolvedValueOnce(response({}, false) as Response)
    updateFields({ wrapperPage: 44 })
    await screen.findByText(/Không thể tải trang đã chọn/)
    expect(context.values.wrapperPage).toBe(44)
    expect(screen.queryByLabelText('Publish controls')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Tải lại trang' }))
    await screen.findByLabelText('Publish controls')
  })
})
