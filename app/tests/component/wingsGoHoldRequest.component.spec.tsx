import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SiteContactFab } from '@/components/SiteContactFab'
import { SitePathProvider } from '@/providers/SitePath'
import { HOLD_REQUEST_TIMEOUT } from '@/components/WingsGoHoldRequest/useHoldRequest'
import { FormBlock } from '@/blocks/Form/Component'
import Link from 'next/link'

const refresh = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({ refresh }) }))
vi.mock('@/components/RichText', () => ({ default: () => <span>CMS message</span> }))
vi.mock('@/utilities/getURL', () => ({ getClientSideURL: () => '' }))
vi.mock('@/blocks/Form/TurnstileWidget', () => ({ TurnstileWidget: ({ onToken }: { onToken: (token: string) => void }) =>
  <button type="button" onClick={() => onToken('fresh-qa-token')}>Complete QA verification</button>,
}))
const fields = [
  { blockType: 'text', name: 'full-name', label: 'CMS name', required: true },
  { blockType: 'text', name: 'phone', label: 'CMS phone', required: true },
  { blockType: 'number', name: 'guests', label: 'CMS guests', defaultValue: 2, required: true },
  { blockType: 'checkbox', name: 'consent', label: 'CMS consent', defaultValue: true, required: true },
]
type Body = { idempotencyKey: string; context: { departureId: string; departureDate: string; tourId: string; guests: number }; submissionData: unknown[] }
const submitted: Body[] = []
const lookedUp: Body[] = []
let send: (body: Body) => Promise<Response>
let lookup: (body: Body) => Promise<Response>
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const saved = (body: Body) => response({ status: 'saved', receipt: {
  ...body.context, tourTitle: 'Seoul QA', phoneMasked: '090 ••• 222',
} })
const open = async () => {
  render(<SitePathProvider publicPathname="/" publicLocale="vi">
    <Link href="/lien-he?intent=hold-seat&tourId=105&departureId=201&departureDate=2027-05-21&guests=4&source=schedule">First departure</Link>
    <Link href="/lien-he?intent=hold-seat&tourId=106&departureId=202&departureDate=2027-05-22&guests=6&source=homepage">Other departure</Link>
    <SiteContactFab locale="vi" siteCode="wings-go" />
  </SitePathProvider>)
  fireEvent.click(screen.getByText('First departure'))
  await screen.findByLabelText(/Họ và tên/, undefined, { timeout: 5000 })
}
const fill = () => {
  fireEvent.change(screen.getByLabelText(/Họ và tên/), { target: { value: ' QA traveler ' } })
  fireEvent.change(screen.getByLabelText(/Số điện thoại/), { target: { value: '0903000222' } })
}
const submit = () => fireEvent.submit(screen.getByRole('button', { name: 'Gửi yêu cầu giữ chỗ' }).closest('form')!)

beforeEach(() => {
  window.sessionStorage.removeItem('wingsgo-contact:v1')
  submitted.length = 0
  lookedUp.length = 0
  refresh.mockReset()
  send = async () => response({ status: 'accepted' }, 202)
  lookup = async (body) => saved(body)
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      const body = JSON.parse(String(init.body)) as Body
      if (url.includes('mode=status')) { lookedUp.push(body); return lookup(body) }
      submitted.push(body)
      return send(body)
    }
    const params = new URL(url, window.location.origin).searchParams
    return response({ form: { id: 7, fields }, context: {
      intent: 'hold-seat', tourId: params.get('tourId') || '105', tourTitle: 'Seoul QA',
      departureId: params.get('departureId'), departureDate: params.get('departureDate'),
      guests: Number(params.get('guests')), source: params.get('source'),
    } })
  }))
})
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals() })

describe('WingsGo hold handoff state machine', () => {
  it('inherits guests instead of CMS defaults and omits the legacy consent checkbox', async () => {
    await open()
    expect(screen.getByLabelText(/Số lượng khách/)).toHaveProperty('value', '4')
    expect(screen.queryByRole('checkbox')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Tăng số khách' }))
    expect(screen.getByLabelText(/Số lượng khách/)).toHaveProperty('value', '5')
    expect(screen.getByText('21/05/2027')).toBeTruthy()
    expect(screen.getByText('Điều gì xảy ra sau khi gửi?').closest('details')?.hasAttribute('open')).toBe(false)
  })

  it.each(['0', '-1', '1.5', '100'])('rejects invalid guests %s without calling API', async (guests) => {
    await open()
    fill()
    fireEvent.change(screen.getByLabelText(/Số lượng khách/), { target: { value: guests } })
    submit()
    await screen.findByText('Số khách cần là số nguyên từ 1 đến 99.')
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/Số lượng khách/)))
    expect(submitted).toHaveLength(0)
  })

  it('focuses the first invalid field and links its message when the name is whitespace', async () => {
    await open()
    fireEvent.change(screen.getByLabelText(/Họ và tên/), { target: { value: '   ' } })
    submit()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(/Họ và tên/)))
    expect(screen.getByLabelText(/Họ và tên/).getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByLabelText(/Họ và tên/).getAttribute('aria-describedby')).toBe('hold-full-name-error')
    expect(submitted).toHaveLength(0)
  })

  it('preserves draft through Escape, continue and delete; empty reopen has no PII', async () => {
    await open()
    fill()
    fireEvent.keyDown(document, { key: 'Escape' })
    await screen.findByRole('heading', { name: 'Bạn muốn dừng nhập?' })
    fireEvent.keyDown(document, { key: 'Escape' })
    await screen.findByLabelText(/Họ và tên/)
    expect(screen.getByLabelText(/Họ và tên/)).toHaveProperty('value', ' QA traveler ')
    fireEvent.click(screen.getByRole('button', { name: 'Đóng popup' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Tiếp tục nhập' }))
    expect(screen.getByLabelText(/Số điện thoại/)).toHaveProperty('value', '0903000222')
    fireEvent.click(screen.getByRole('button', { name: 'Đóng popup' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Xóa thông tin và đóng' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByText('First departure'))
    expect(await screen.findByLabelText(/Họ và tên/)).toHaveProperty('value', '')
  })

  it('uses the stored receipt to prefill another tour and the contact page in the same tab', async () => {
    await open()
    fill()
    submit()
    const title = await screen.findByRole('heading', { name: 'Đã nhận yêu cầu giữ chỗ' })
    expect(document.activeElement).toBe(title)
    expect(screen.getByText('090 ••• 222')).toBeTruthy()
    expect(screen.queryByText('0903000222')).toBeNull()
    expect(lookedUp[0]).toEqual(submitted[0])
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại lịch khởi hành' }))
    fireEvent.click(screen.getByText('Other departure'))
    expect(await screen.findByLabelText(/Họ và tên/)).toHaveProperty('value', 'QA traveler')
    expect(screen.getByLabelText(/Số điện thoại/)).toHaveProperty('value', '0903000222')
    expect(screen.getByLabelText(/Số lượng khách/)).toHaveProperty('value', '6')
    expect(screen.getByText('22/05/2027')).toBeTruthy()
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(submitted).toHaveLength(1)
    expect(submitted[0].submissionData).not.toContainEqual(expect.objectContaining({ field: 'consent' }))

    cleanup()
    const contactForm = { id: 'contact', fields, confirmationType: 'message' }
    render(<SitePathProvider publicPathname="/lien-he" publicLocale="vi">
      <FormBlock enableIntro={false} form={contactForm as never} omitWingsGoContactConsent publicPathname="/lien-he" siteCode="wings-go" />
    </SitePathProvider>)
    expect(screen.getByLabelText(/Họ và tên/)).toHaveProperty('value', 'QA traveler')
    expect(screen.getByLabelText(/Số điện thoại/)).toHaveProperty('value', '0903000222')
    expect(screen.getByLabelText(/Số lượng khách/)).toHaveProperty('value', '2')
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  it('retains a required checkbox on another form shown on the WingsGo contact page', () => {
    const contactForm = { id: 'secondary-contact', fields, confirmationType: 'message' }
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    })
    render(<SitePathProvider publicPathname="/lien-he" publicLocale="vi">
      <FormBlock enableIntro={false} form={contactForm as never} publicPathname="/lien-he" siteCode="wings-go" />
    </SitePathProvider>)
    expect(screen.getByRole('checkbox', { name: /CMS consent/ }).getAttribute('aria-required')).toBe('true')
  })

  it('allows same-key retry only after explicit fixed-input not-saved evidence', async () => {
    send = async () => response({ status: 'not_saved', code: 'invalid_hold_fields' }, 422)
    await open()
    fill()
    submit()
    await screen.findByRole('heading', { name: 'Yêu cầu chưa được lưu' })
    expect(screen.getByLabelText(/Số điện thoại/)).toHaveProperty('value', '0903000222')
    send = async () => response({ status: 'accepted' }, 202)
    fireEvent.click(screen.getByRole('button', { name: 'Thử gửi lại' }))
    await screen.findByRole('heading', { name: 'Đã nhận yêu cầu giữ chỗ' })
    expect(submitted[1].idempotencyKey).toBe(submitted[0].idempotencyKey)
  })

  it('never treats accepted alone or a missing lookup record as saved; retains unknown across another CTA', async () => {
    lookup = async () => response({ status: 'unknown' })
    await open()
    fill()
    submit()
    await screen.findByRole('heading', { name: 'Đang kiểm tra yêu cầu' })
    expect(screen.queryByRole('button', { name: 'Thử gửi lại' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại lịch khởi hành' }))
    fireEvent.click(screen.getByText('Other departure'))
    await screen.findByText('22/05/2027')
    expect(screen.getByLabelText(/Họ và tên/)).toHaveProperty('value', '')
    expect(screen.getByLabelText(/Số điện thoại/)).toHaveProperty('value', '')
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByText('First departure'))
    await screen.findByRole('heading', { name: 'Đang kiểm tra yêu cầu' })
    lookup = async (body) => saved(body)
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra trạng thái' }))
    await screen.findByRole('heading', { name: 'Đã nhận yêu cầu giữ chỗ' })
    expect(submitted).toHaveLength(1)
    expect(lookedUp[1]).toEqual(submitted[0])
  })

  it('ends a hung send, blocks double/Enter/close, ignores late replies and checks the same request', async () => {
    let finish!: (response: Response) => void
    send = () => new Promise((resolve) => { finish = resolve })
    await open()
    fill()
    const form = screen.getByRole('button', { name: 'Gửi yêu cầu giữ chỗ' }).closest('form')!
    vi.useFakeTimers()
    fireEvent.submit(form)
    await act(async () => { await Promise.resolve() })
    fireEvent.submit(form)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(submitted).toHaveLength(1)
    expect(screen.queryByRole('heading', { name: 'Bạn muốn dừng nhập?' })).toBeNull()
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_REQUEST_TIMEOUT + 1) })
    expect(screen.getByRole('heading', { name: 'Đang kiểm tra yêu cầu' })).toBeTruthy()
    await act(async () => finish(response({ status: 'accepted' }, 202)))
    expect(lookedUp).toHaveLength(0)
    vi.useRealTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra trạng thái' }))
    await screen.findByRole('heading', { name: 'Đã nhận yêu cầu giữ chỗ' })
  })

  it('restores a slug-only unresolved CTA even when the CMS loader is later unavailable', async () => {
    lookup = async () => response({ status: 'unknown' })
    await open()
    fireEvent.keyDown(document, { key: 'Escape' })
    const first = screen.getByText('First departure')
    first.setAttribute('href', '/lien-he?intent=hold-seat&tour=seoul&departureId=201&departureDate=2027-05-21&source=schedule')
    fireEvent.click(first)
    await screen.findByLabelText(/Họ và tên/)
    expect(screen.getByLabelText(/Số lượng khách/)).toHaveProperty('value', '2')
    fill()
    submit()
    await screen.findByRole('heading', { name: 'Đang kiểm tra yêu cầu' })
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại lịch khởi hành' }))
    fireEvent.click(screen.getByText('Other departure'))
    await screen.findByText('22/05/2027')
    fireEvent.keyDown(document, { key: 'Escape' })
    const original = fetch
    vi.stubGlobal('fetch', vi.fn((url, init) => init?.method === 'POST' ? original(url, init) : Promise.resolve(response({}, 503))))
    fireEvent.click(first)
    await screen.findByRole('heading', { name: 'Đang kiểm tra yêu cầu' })
    lookup = async (body) => saved(body)
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra trạng thái' }))
    await screen.findByRole('heading', { name: 'Đã nhận yêu cầu giữ chỗ' })
    expect(lookedUp[1]).toEqual(submitted[0])
    expect(submitted).toHaveLength(1)
  })

  it('retains original identity when an unresolved request is reopened, checked not-saved and safely retried', async () => {
    lookup = async () => response({ status: 'unknown' })
    await open()
    fill()
    submit()
    await screen.findByRole('heading', { name: 'Đang kiểm tra yêu cầu' })
    expect(screen.getByText(/Bạn có thể liên hệ qua kênh hỗ trợ/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại lịch khởi hành' }))
    fireEvent.click(screen.getByText('Other departure'))
    await screen.findByText('22/05/2027')
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByText('First departure'))
    await screen.findByRole('heading', { name: 'Đang kiểm tra yêu cầu' })
    lookup = async () => response({ status: 'not_saved', code: 'invalid_hold_fields' })
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra trạng thái' }))
    await screen.findByRole('heading', { name: 'Yêu cầu chưa được lưu' })
    lookup = async (body) => saved(body)
    fireEvent.click(screen.getByRole('button', { name: 'Thử gửi lại' }))
    await screen.findByRole('heading', { name: 'Đã nhận yêu cầu giữ chỗ' })
    expect(submitted[1].idempotencyKey).toBe(submitted[0].idempotencyKey)
    expect(submitted[1]).toEqual(submitted[0])
  })

  it('only shows sold-out from the exact business response and refreshes the actual schedule', async () => {
    send = async (body) => response({ code: 'departure_sold_out', context: body.context }, 409)
    await open()
    fill()
    submit()
    await screen.findByRole('heading', { name: 'Đợt khởi hành đã hết chỗ' })
    expect(screen.getByText('21/05/2027')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Xem lịch khởi hành' }))
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(lookedUp).toHaveLength(0)
  })

  it('reopens a pending hold when the same departure CTA changes to inquiry', async () => {
    lookup = async () => response({ status: 'unknown' })
    await open()
    fill()
    submit()
    await screen.findByRole('heading', { name: 'Đang kiểm tra yêu cầu' })
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại lịch khởi hành' }))
    const first = screen.getByText('First departure')
    first.setAttribute('href', first.getAttribute('href')!.replace('hold-seat', 'inquiry'))
    fireEvent.click(first)
    await screen.findByRole('heading', { name: 'Đang kiểm tra yêu cầu' })
    lookup = async (body) => saved(body)
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra trạng thái' }))
    await screen.findByRole('heading', { name: 'Đã nhận yêu cầu giữ chỗ' })
    expect(lookedUp[1]).toEqual(submitted[0])
    expect(submitted).toHaveLength(1)
  })

  it('remounts repeated same-key security challenges and blocks Enter/click without a fresh token', async () => {
    send = async () => response({ challengeRequired: true, siteKey: 'same-qa-site-key' }, 403)
    await open()
    fill()
    submit()
    const firstWidget = await screen.findByRole('button', { name: 'Complete QA verification' })
    expect(screen.getByRole('button', { name: 'Gửi yêu cầu giữ chỗ' })).toHaveProperty('disabled', true)
    submit()
    await act(async () => {})
    expect(submitted).toHaveLength(1)
    fireEvent.click(firstWidget)
    submit()
    await waitFor(() => expect(submitted).toHaveLength(2))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Complete QA verification' })).not.toBe(firstWidget))
    expect(screen.getByRole('button', { name: 'Gửi yêu cầu giữ chỗ' })).toHaveProperty('disabled', true)
    fireEvent.click(screen.getByRole('button', { name: 'Complete QA verification' }))
    send = async () => response({ status: 'accepted' }, 202)
    submit()
    await screen.findByRole('heading', { name: 'Đã nhận yêu cầu giữ chỗ' })
    expect(submitted).toHaveLength(3)
    expect(new Set(submitted.map((body) => body.idempotencyKey)).size).toBe(1)
  })

  it('reloads availability after closing a sold-out result so an open row can be requested again', async () => {
    send = async (body) => response({ code: 'departure_sold_out', context: body.context }, 409)
    await open()
    fill()
    submit()
    await screen.findByRole('heading', { name: 'Đợt khởi hành đã hết chỗ' })
    fireEvent.click(screen.getByRole('button', { name: 'Xem lịch khởi hành' }))
    fireEvent.click(screen.getByText('First departure'))
    expect(await screen.findByLabelText(/Họ và tên/)).toHaveProperty('value', '')
    expect(screen.queryByRole('heading', { name: 'Đợt khởi hành đã hết chỗ' })).toBeNull()
  })
})
