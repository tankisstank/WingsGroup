import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import React from 'react'
import Link from 'next/link'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SiteContactFab } from '@/components/SiteContactFab'
import { SitePathProvider } from '@/providers/SitePath'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock('@/utilities/getURL', () => ({ getClientSideURL: () => '' }))
vi.mock('@/components/RichText', () => ({ default: () => <span>CMS copy</span> }))

const fields = [
  { blockType: 'text', label: 'Full name', name: 'full-name', required: true },
  { blockType: 'text', label: 'Phone', name: 'phone', required: true },
  { blockType: 'number', label: 'Guests', name: 'guests', required: true, defaultValue: 2 },
  { blockType: 'checkbox', label: 'QA consent', name: 'consent', required: true },
]
const postBodies: Record<string, any>[] = []
let post: (body: Record<string, any>) => Promise<Response>
const accepted = () => new Response(JSON.stringify({ status: 'accepted' }), { status: 202 })

const openFixture = (locale: 'en' | 'vi' = 'vi') => render(
  <SitePathProvider publicLocale={locale} publicPathname="/">
    <nav><Link data-wingsgo-contact="cms-cta" href="/lien-he">Contact navigation</Link></nav>
    <Link data-wingsgo-contact="landing-request" href="/lien-he">Landing request</Link>
    <Link href="/lien-he?intent=hold-seat&tourId=105&departureId=201&departureDate=2027-05-20&guests=3&source=schedule">First departure</Link>
    <Link href="/lien-he?intent=hold-seat&tourId=105&departureId=202&departureDate=2027-05-21&guests=4&source=departure-strip">Second departure</Link>
    <SiteContactFab locale={locale} siteCode="wings-go" />
  </SitePathProvider>,
)

const fillRequest = async () => {
  const name = await screen.findByLabelText(/Họ và tên|Full name/)
  fireEvent.change(name, { target: { value: 'US077 QA' } })
  fireEvent.change(screen.getByLabelText(/Số điện thoại|Phone/), { target: { value: '0903000222' } })
  fireEvent.click(screen.getByRole('checkbox', { name: /QA consent/ }))
  return screen.getByRole('button', { name: /Gửi yêu cầu|Send seat hold request/ })
}

beforeEach(() => {
  postBodies.length = 0
  post = async () => accepted()
  document.documentElement.lang = 'vi'
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  vi.stubGlobal('fetch', vi.fn(async (input: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      const body = JSON.parse(String(init.body))
      if (input.includes('mode=status')) return new Response(JSON.stringify({ status: 'saved', receipt: {
        tourId: body.context.tourId, departureId: body.context.departureId,
        tourTitle: 'Seoul QA', departureDate: body.context.departureDate,
        guests: body.context.guests, phoneMasked: '090 ••• 222',
      } }))
      postBodies.push(body)
      return post(body)
    }
    const params = new URL(input, window.location.origin).searchParams
    return new Response(JSON.stringify({
      context: {
        intent: params.get('intent'),
        tourId: params.get('tourId') || undefined,
        tourTitle: params.has('tourId') ? 'Seoul QA' : undefined,
        departureId: params.get('departureId') || undefined,
        departureDate: params.get('departureDate') || undefined,
        guests: Number(params.get('guests')) || 2,
        source: params.get('source'),
      },
      form: { id: 16, fields, confirmationType: 'message', title: 'WingsGo CMS' },
    }))
  }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  document.documentElement.lang = ''
})

describe('US-077 shared contact popup', () => {
  it('renders the English form, context and received message without changing route', async () => {
    document.documentElement.lang = 'en'
    openFixture('en')
    fireEvent.click(screen.getByRole('link', { name: 'First departure' }))
    expect(screen.getByRole('heading', { name: 'Request a seat hold' })).toBeTruthy()
    await screen.findByText('20/05/2027', undefined, { timeout: 5000 })
    const submit = await fillRequest()
    fireEvent.click(submit)
    await screen.findByText('Seat hold request received')
    expect(vi.mocked(fetch).mock.calls[0][0]).toContain('locale=en')
  })

  it('keeps the contact-page fallback available when loading the form fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })))
    openFixture()
    fireEvent.click(screen.getByRole('button', { name: 'Liên hệ' }))
    await screen.findByText('Chưa tải được biểu mẫu. Yêu cầu của bạn chưa được gửi.')
    expect(screen.getByRole('link', { name: 'Mở trang liên hệ' }).getAttribute('href')).toBe('/lien-he')
    expect(postBodies).toHaveLength(0)
  })

  it('opens the exact row, restores focus, then opens another departure without stale context', async () => {
    openFixture()
    const first = screen.getByRole('link', { name: 'First departure' })
    fireEvent.click(first)
    expect(await screen.findByText('Seoul QA')).toBeTruthy()
    expect(screen.getByText('20/05/2027')).toBeTruthy()
    expect(screen.getByLabelText(/Số.*khách/)).toHaveProperty('value', '3')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(first)
    fireEvent.click(screen.getByRole('link', { name: 'Second departure' }))
    await screen.findByText('21/05/2027')
    expect(screen.queryByText('20/05/2027')).toBeNull()
    expect(screen.getByLabelText(/Số.*khách/)).toHaveProperty('value', '4')
    const submit = await fillRequest()
    fireEvent.change(screen.getByLabelText(/Số.*khách/), { target: { value: '5' } })
    fireEvent.click(submit)
    await screen.findByText('Đã nhận yêu cầu giữ chỗ')
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Đã nhận yêu cầu giữ chỗ' }))
    expect(postBodies[0]).toMatchObject({
      formId: 16,
      context: { departureId: '202', departureDate: '2027-05-21', tourId: '105', guests: 5, source: 'departure-strip' },
    })
  })

  it('keeps inputs and reuses the request key after a lost response; blocks double submit and premature success', async () => {
    let finish: (response: Response) => void = () => {}
    post = () => new Promise<Response>((resolve) => { finish = resolve })
    openFixture()
    fireEvent.click(screen.getByRole('link', { name: 'First departure' }))
    const submit = await fillRequest()
    fireEvent.click(submit)
    fireEvent.click(submit)
    await waitFor(() => expect(postBodies).toHaveLength(1))
    expect(submit).toHaveProperty('disabled', true)
    expect(screen.queryByText('Đã nhận yêu cầu. WingsGo sẽ liên hệ xác nhận chỗ')).toBeNull()
    await act(async () => finish(new Response(JSON.stringify({ error: 'Still saving' }), { status: 409 })))
    await screen.findByText('Đang kiểm tra yêu cầu')
    expect(screen.queryByRole('button', { name: 'Thử gửi lại' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra trạng thái' }))
    await screen.findByText('Đã nhận yêu cầu giữ chỗ')
    expect(postBodies).toHaveLength(1)
    expect(new Set(postBodies.map((body) => body.idempotencyKey)).size).toBe(1)
  })

  it('does not submit missing consent or invalid phone; changes key for an edited request', async () => {
    post = async () => new Response(JSON.stringify({ status: 'not_saved', code: 'invalid_hold_fields' }), { status: 422 })
    openFixture()
    fireEvent.click(screen.getByRole('link', { name: 'First departure' }))
    const submit = await fillRequest()
    fireEvent.click(screen.getByRole('checkbox', { name: /QA consent/ }))
    fireEvent.submit(submit.closest('form')!)
    await waitFor(() => expect(screen.getByRole('checkbox', { name: /QA consent/ }).getAttribute('aria-invalid')).toBe('true'))
    expect(postBodies).toHaveLength(0)
    fireEvent.click(screen.getByRole('checkbox', { name: /QA consent/ }))
    fireEvent.change(screen.getByLabelText(/Số điện thoại/), { target: { value: 'not-a-phone' } })
    fireEvent.submit(submit.closest('form')!)
    await act(async () => {})
    expect(postBodies).toHaveLength(0)
    fireEvent.change(screen.getByLabelText(/Số điện thoại/), { target: { value: '0903000222' } })
    fireEvent.click(submit)
    await screen.findByRole('alert')
    fireEvent.change(screen.getByLabelText(/Số.*khách/), { target: { value: '6' } })
    post = async () => accepted()
    fireEvent.click(submit)
    await screen.findByText('Đã nhận yêu cầu giữ chỗ')
    expect(postBodies[1].idempotencyKey).not.toBe(postBodies[0].idempotencyKey)
  })

  it('preserves plain navigation, direct channels and contact-page fallback while intercepting landing CTAs', async () => {
    openFixture()
    const navigation = screen.getByRole('link', { name: 'Contact navigation' })
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true })
    navigation.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    fireEvent.click(screen.getByRole('link', { name: 'Landing request' }))
    await screen.findByLabelText(/Họ và tên/)
    const dialog = screen.getByRole('dialog')
    expect(dialog.querySelector('a[href^="tel:"]')).toBeTruthy()
    expect(dialog.querySelector('a[href^="https://zalo.me/"]')).toBeTruthy()
    expect(within(dialog).getByRole('link', { name: 'Mở trang liên hệ' }).getAttribute('href')).toBe('/lien-he')
    expect(vi.mocked(fetch).mock.calls[0][0]).toContain('source=landing-request')
    const fallback = within(dialog).getByRole('link', { name: 'Mở trang liên hệ' })
    const fallbackEvent = new MouseEvent('click', { bubbles: true, cancelable: true })
    fallback.dispatchEvent(fallbackEvent)
    expect(fallbackEvent.defaultPrevented).toBe(false)
  })
})
