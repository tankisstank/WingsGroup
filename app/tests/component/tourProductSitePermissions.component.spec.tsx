import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const context = vi.hoisted(() => ({
  data: {} as { site?: number },
  isEditing: false,
  initialValue: null as number | string | null,
  setValue: vi.fn(),
  user: { role: 'super-admin', sites: [] as number[] },
}))

vi.mock('@payloadcms/ui', () => ({
  FieldError: () => null,
  FieldLabel: ({ label }: { label?: string }) => React.createElement('label', null, label),
  useAuth: () => ({ user: context.user }),
  useDocumentInfo: () => ({ data: context.data, isEditing: context.isEditing }),
  useField: () => {
    const [value, updateValue] = React.useState(context.initialValue)
    const setValue = React.useCallback((next: number | string | null) => {
      context.setValue(next)
      updateValue(next)
    }, [])
    return { errorMessage: null, setValue, showError: false, value }
  },
}))

import TourProductSiteField from '@/components/TourAuthoring/TourProductSiteField'

const sites = [
  { id: 2, name: 'WingsGo' },
  { id: 3, name: 'WingSide' },
]

const renderField = (readOnly = false) => render(
  <TourProductSiteField field={{ label: 'Site', required: true }} path="site" readOnly={readOnly} />,
)

beforeEach(() => {
  context.data = {}
  context.isEditing = false
  context.initialValue = null
  context.user = { role: 'super-admin', sites: [] }
  context.setValue.mockReset()
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ docs: sites }) }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Site selection permissions in the real create-tour field', () => {
  it('lets a global admin with no assignments select a readable site as a numeric ID', async () => {
    renderField()
    const selector = await screen.findByRole('combobox', { name: 'Site' })
    await screen.findByRole('option', { name: 'WingSide' })
    expect(screen.getByRole('option', { name: 'WingsGo' })).toBeTruthy()
    fireEvent.change(selector, { target: { value: '3' } })
    expect(context.setValue).toHaveBeenCalledWith(3)
    expect((selector as HTMLSelectElement).value).toBe('3')
  })

  it('does not pin a global admin to its single assignment when other sites are readable', async () => {
    context.user.sites = [2]
    renderField()
    await screen.findByRole('option', { name: 'WingSide' })
    expect(context.setValue).not.toHaveBeenCalled()
    expect((screen.getByRole('combobox', { name: 'Site' }) as HTMLSelectElement).value).toBe('')
  })

  it('preserves prefill for a one-site editor without offering another readable site', async () => {
    context.user = { role: 'editor', sites: [2] }
    renderField()
    await waitFor(() => expect(context.setValue).toHaveBeenCalledWith(2))
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(screen.queryByRole('option', { name: 'WingSide' })).toBeNull()
  })

  it('filters the selector for a multisite manager even if the API contains another site', async () => {
    context.user = { role: 'site-manager', sites: [2, 3] }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ docs: [...sites, { id: 6, name: 'WingsCare' }] }),
    }))
    renderField()
    await screen.findByRole('option', { name: 'WingSide' })
    expect(screen.queryByRole('option', { name: 'WingsCare' })).toBeNull()
  })

  it('does not offer API sites to an unassigned editor', async () => {
    context.user = { role: 'editor', sites: [] }
    renderField()
    await screen.findByText('Tài khoản chưa được gán site.')
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(context.setValue).not.toHaveBeenCalled()
  })

  it('keeps an existing document site fixed for a global admin', async () => {
    context.data = { site: 3 }
    context.isEditing = true
    context.initialValue = 3
    renderField()
    await screen.findByText('WingSide')
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(context.setValue).not.toHaveBeenCalled()
  })

  it('never prefills or offers a writable selector for a read-only field', async () => {
    context.user = { role: 'editor', sites: [2] }
    renderField(true)
    await act(async () => { await Promise.resolve() })
    expect(screen.queryByRole('combobox')).toBeNull()
    expect(context.setValue).not.toHaveBeenCalled()
  })

  it('waits for readable sites instead of assigning an account site while loading', async () => {
    context.user.sites = [2]
    let resolveSites!: (value: unknown) => void
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise((resolve) => { resolveSites = resolve })))
    renderField()
    expect(context.setValue).not.toHaveBeenCalled()
    await act(async () => { resolveSites({ ok: true, json: async () => ({ docs: sites }) }) })
    await screen.findByRole('option', { name: 'WingSide' })
    expect(context.setValue).not.toHaveBeenCalled()
  })

  it.each(['empty', 'http-error', 'network-error'])('does not invent or assign a site on %s API response', async (kind) => {
    const fetchMock = kind === 'network-error'
      ? vi.fn().mockRejectedValue(new Error('offline'))
      : vi.fn().mockResolvedValue({ ok: kind !== 'http-error', json: async () => ({ docs: [] }) })
    vi.stubGlobal('fetch', fetchMock)
    renderField()
    await act(async () => { await Promise.resolve() })
    expect(screen.queryByRole('option', { name: 'WingSide' })).toBeNull()
    expect(context.setValue).not.toHaveBeenCalled()
  })

  it.each(['empty', 'http-error', 'network-error'])('does not default a stale editor assignment on %s response', async (kind) => {
    context.user = { role: 'editor', sites: [2] }
    const fetchMock = kind === 'network-error'
      ? vi.fn().mockRejectedValue(new Error('offline'))
      : vi.fn().mockResolvedValue({ ok: kind !== 'http-error', json: async () => ({ docs: [] }) })
    vi.stubGlobal('fetch', fetchMock)
    renderField()
    await act(async () => { await Promise.resolve() })
    expect(context.setValue).not.toHaveBeenCalled()
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('retains the API relation ID type when readable sites use string identifiers', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ docs: [{ id: 'wings-go', name: 'WingsGo' }, { id: 'wing-side', name: 'WingSide' }] }),
    }))
    renderField()
    await screen.findByRole('option', { name: 'WingSide' })
    fireEvent.change(screen.getByRole('combobox', { name: 'Site' }), { target: { value: 'wing-side' } })
    expect(context.setValue).toHaveBeenCalledWith('wing-side')
  })

})
