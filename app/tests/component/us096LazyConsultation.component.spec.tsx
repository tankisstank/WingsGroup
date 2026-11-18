import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React, { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { RetailTourConsultationDialog } from '@/tours/RetailTourConsultationDialog'
import {
  TourDepartureSelectionProvider,
  useTourDepartureSelection,
} from '@/tours/TourDepartureSelectionContext'
import { TourDetailPage } from '@/tours/StructuredPages'
import type { TourResolvedData } from '@/tours/types'

let mockMode: 'real' | 'fail' = 'real'
let importAttempts = 0

vi.mock('@/tours/RetailTourConsultationContent', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/tours/RetailTourConsultationContent')>()
  return {
    ...actual,
    get RetailTourConsultationContent() {
      importAttempts++
      if (mockMode === 'fail') {
        throw new Error('Simulated network error')
      }
      return actual.RetailTourConsultationContent
    },
  }
})

vi.mock('@/components/Media', () => ({ Media: () => <span>photo</span> }))
vi.mock('@/components/SiteLink', () => ({
  SiteLink: ({ children, href, onClick, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={String(href)} onClick={onClick} {...props}>
      {children}
    </a>
  ),
}))

const RealDate = Date

beforeEach(() => {
  vi.stubGlobal('Date', new Proxy(RealDate, {
    construct(target, args, newTarget) {
      return Reflect.construct(target, args.length ? args : ['2026-11-19T12:00:00.000Z'], newTarget)
    },
  }))
  HTMLDialogElement.prototype.showModal = vi.fn(function mockShowModal(this: HTMLDialogElement) {
    this.open = true
  })
  HTMLDialogElement.prototype.close = vi.fn(function mockClose(this: HTMLDialogElement) {
    this.open = false
  })
  mockMode = 'real'
  importAttempts = 0
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  mockMode = 'real'
  importAttempts = 0
})

const baseTour = {
  id: 105,
  title: 'Seoul - Nami - Everland 5N4D',
  slug: 'seoul-nami-everland-5n4d',
  durationDays: 5,
  durationNights: 4,
}

const sampleDeparture = {
  id: 101,
  departureDate: '2026-11-20T00:00:00.000Z',
  departureCity: 'Hà Nội',
  airline: 'Vietnam Airlines',
  priceFrom: 12000000,
  currency: 'VND',
  availabilityStatus: 'open' as const,
  commerceVerified: true,
}

describe('US-096 WP3: Bounded on-demand RetailTourConsultationDialog', () => {
  it('closed=no load: shell remains mounted closed with no body loaded and zero import attempts', () => {
    render(
      <TourDepartureSelectionProvider
        departures={[sampleDeparture]}
        initialDeparture={sampleDeparture}
      >
        <RetailTourConsultationDialog
          isOpen={false}
          nextDeparture={sampleDeparture}
          onClose={vi.fn()}
          tour={baseTour}
        />
      </TourDepartureSelectionProvider>,
    )

    const dialog = document.querySelector<HTMLDialogElement>('[data-od-id="tour-consultation-dialog"]')
    expect(dialog).toBeTruthy()
    expect(dialog?.open).toBe(false)
    expect(importAttempts).toBe(0)
    expect(document.querySelector('[data-od-id="consultation-loading-state"]')).toBeNull()
    expect(document.querySelector('[data-od-id="consultation-snapshot"]')).toBeNull()
  })

  it('first click unresolved load: displays accessible loading inside native dialog shell with stable close button', async () => {
    render(
      <TourDepartureSelectionProvider
        departures={[sampleDeparture]}
        initialDeparture={sampleDeparture}
      >
        <RetailTourConsultationDialog
          isOpen={true}
          nextDeparture={sampleDeparture}
          onClose={vi.fn()}
          tour={baseTour}
        />
      </TourDepartureSelectionProvider>,
    )

    const dialog = document.querySelector<HTMLDialogElement>('[data-od-id="tour-consultation-dialog"]')
    expect(dialog).toBeTruthy()
    expect(dialog?.open).toBe(true)

    // Verify dialog header elements are mounted in shell
    expect(document.getElementById('consultation-dialog-title')).toBeTruthy()
    expect(document.querySelector('[data-od-id="consultation-close-btn"]')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toContain('Đang tải thông tin tư vấn')
    expect(document.querySelector('[data-od-id="consultation-snapshot"]')).toBeNull()
    expect(document.querySelector('[data-od-id="consultation-hotline-btn"]')?.getAttribute('href')).toBe('tel:0948786775')
    expect(document.querySelector('[data-od-id="consultation-zalo-btn"]')?.getAttribute('href')).toBe('https://zalo.me/4142059657526524531')
    const form = document.querySelector('[data-od-id="consultation-form-cta"]')!
    const formHref = form.getAttribute('href')
    expect(formHref).toContain('intent=hold-seat')
    expect(formHref).toContain('departureId=101')
    expect(formHref).toContain('departureDate=2026-11-20')
    expect(formHref).toContain('guests=2')

    // Eventually resolves to snapshot
    await waitFor(() => {
      expect(document.querySelector('[data-od-id="consultation-snapshot"]')).toBeTruthy()
    })
    expect(importAttempts).toBeGreaterThanOrEqual(1)
    expect(document.querySelector('[data-od-id="consultation-form-cta"]')).toBe(form)
    expect(form.getAttribute('href')).toBe(formHref)
  })

  it('failed import does not autonomously loop; click retry explicitly recovers', async () => {
    mockMode = 'fail'

    const TestHarness = () => {
      const [isOpen, setIsOpen] = useState(true)
      return (
        <RetailTourConsultationDialog
          isOpen={isOpen}
          nextDeparture={sampleDeparture}
          onClose={() => setIsOpen(false)}
          tour={baseTour}
        />
      )
    }

    render(
      <TourDepartureSelectionProvider
        departures={[sampleDeparture]}
        initialDeparture={sampleDeparture}
      >
        <TestHarness />
      </TourDepartureSelectionProvider>,
    )

    // Wait for error state to appear
    await waitFor(() => {
      expect(document.querySelector('[data-od-id="consultation-error-state"]')).toBeTruthy()
    })

    const hotline = document.querySelector('[data-od-id="consultation-hotline-btn"]')!
    const zalo = document.querySelector('[data-od-id="consultation-zalo-btn"]')!
    const form = document.querySelector('[data-od-id="consultation-form-cta"]')!
    const formHref = form.getAttribute('href')
    expect(hotline.getAttribute('href')).toBe('tel:0948786775')
    expect(zalo.getAttribute('href')).toBe('https://zalo.me/4142059657526524531')
    expect(formHref).toContain('departureId=101')
    expect(formHref).toContain('intent=hold-seat')

    const initialAttempts = importAttempts
    expect(initialAttempts).toBe(1)

    // Ensure it does not autonomously retry in a loop
    await new Promise((r) => setTimeout(r, 60))
    expect(importAttempts).toBe(1)

    const retryBtn = document.querySelector<HTMLButtonElement>('[data-od-id="consultation-retry-btn"]')!
    retryBtn.focus()
    fireEvent.click(retryBtn, { detail: 0 })
    const closeBtn = document.querySelector('[data-od-id="consultation-close-btn"]')!
    expect(document.activeElement).toBe(closeBtn)
    expect(document.querySelector('[data-od-id="consultation-form-cta"]')).toBe(form)
    expect(form.getAttribute('href')).toBe(formHref)
    await waitFor(() => expect(importAttempts).toBe(2))
    await waitFor(() => expect(document.querySelector('[data-od-id="consultation-error-state"]')).toBeTruthy())
    expect(document.activeElement).toBe(closeBtn)
    expect(document.querySelector('[data-od-id="consultation-hotline-btn"]')).toBe(hotline)
    expect(document.querySelector('[data-od-id="consultation-zalo-btn"]')).toBe(zalo)

    mockMode = 'real'
    const secondRetry = document.querySelector<HTMLButtonElement>('[data-od-id="consultation-retry-btn"]')!
    secondRetry.focus()
    fireEvent.click(secondRetry, { detail: 0 })
    expect(document.activeElement).toBe(closeBtn)
    await waitFor(() => {
      expect(document.querySelector('[data-od-id="consultation-snapshot"]')).toBeTruthy()
    })
    expect(importAttempts).toBe(3)
    expect(document.querySelector('[data-od-id="consultation-form-cta"]')).toBe(form)
    expect(form.getAttribute('href')).toBe(formHref)
  })

  it('keeps tenant and live selection in the form link while content fails and recovers', async () => {
    mockMode = 'fail'
    const SelectionControls = () => {
      const context = useTourDepartureSelection()
      return (
        <>
          <button onClick={() => context.setGuestCount(4)} type="button">Change guests</button>
          <button onClick={() => context.setIsPrivateTour(true)} type="button">Choose private</button>
          <RetailTourConsultationDialog
            hotlines={[{ raw: '0919000000', normalized: '0919000000', href: 'tel:0919000000' }]}
            isOpen={true}
            locale="en"
            nextDeparture={sampleDeparture}
            onClose={() => {}}
            siteCode="wing-side"
            tour={{ ...baseTour, discoveryContext: { discovery: { q: 'family' } } }}
          />
        </>
      )
    }
    render(
      <TourDepartureSelectionProvider departures={[sampleDeparture]} initialDeparture={sampleDeparture}>
        <SelectionControls />
      </TourDepartureSelectionProvider>,
    )
    const form = document.querySelector<HTMLAnchorElement>('[data-od-id="consultation-form-cta"]')!
    expect(form.getAttribute('href')).toContain('/contact-us?')
    expect(form.getAttribute('href')).toContain('q=family')
    expect(form.getAttribute('href')).toContain('guests=2')
    expect(document.querySelector('[data-od-id="consultation-hotline-btn"]')?.getAttribute('href'))
      .toBe('tel:0919000000')
    await waitFor(() => expect(document.querySelector('[data-od-id="consultation-error-state"]')).toBeTruthy())
    fireEvent.click(screen.getByText('Change guests'))
    fireEvent.click(screen.getByText('Choose private'))
    expect(form.getAttribute('href')).toContain('guests=4')
    expect(form.getAttribute('href')).toContain('intent=request-quote')
    expect(form.getAttribute('href')).not.toContain('departureId=')
    const updatedHref = form.getAttribute('href')
    mockMode = 'real'
    fireEvent.click(document.querySelector('[data-od-id="consultation-retry-btn"]')!)
    await waitFor(() => expect(document.querySelector('[data-od-id="consultation-snapshot"]')).toBeTruthy())
    expect(document.querySelector('[data-od-id="consultation-form-cta"]')).toBe(form)
    expect(form.getAttribute('href')).toBe(updatedHref)
    expect(document.querySelector('[data-od-id="consultation-snapshot"]')?.textContent).toContain('4 khách')
  })

  it('Escape/close while loading: closing before import resolves must not reopen dialog', async () => {
    const handleClose = vi.fn()

    const DialogController = () => {
      const [isOpen, setIsOpen] = useState(true)
      return (
        <RetailTourConsultationDialog
          isOpen={isOpen}
          nextDeparture={sampleDeparture}
          onClose={() => {
            handleClose()
            setIsOpen(false)
          }}
          tour={baseTour}
        />
      )
    }

    render(
      <TourDepartureSelectionProvider
        departures={[sampleDeparture]}
        initialDeparture={sampleDeparture}
      >
        <DialogController />
      </TourDepartureSelectionProvider>,
    )

    const dialog = document.querySelector<HTMLDialogElement>('[data-od-id="tour-consultation-dialog"]')!
    expect(dialog.open).toBe(true)

    // Trigger close via close button or Escape
    const closeBtn = document.querySelector<HTMLButtonElement>('[data-od-id="consultation-close-btn"]')!
    fireEvent.click(closeBtn)

    expect(handleClose).toHaveBeenCalledTimes(1)
    expect(dialog.open).toBe(false)

    // Wait microtasks to ensure lazy load resolution does not reopen dialog
    await new Promise((r) => setTimeout(r, 60))
    expect(dialog.open).toBe(false)
  })

  it('resolved dialog: preserves selected departure, guest context, and private tour snapshot', async () => {
    const handleClose = vi.fn()
    const { rerender } = render(
      <TourDepartureSelectionProvider
        departures={[sampleDeparture]}
        initialDeparture={sampleDeparture}
      >
        <RetailTourConsultationDialog
          isOpen={true}
          nextDeparture={sampleDeparture}
          onClose={handleClose}
          tour={baseTour}
        />
      </TourDepartureSelectionProvider>,
    )

    await waitFor(() => {
      expect(document.querySelector('[data-od-id="consultation-snapshot"]')).toBeTruthy()
    })

    const snapshot = document.querySelector('[data-od-id="consultation-snapshot"]')!
    expect(snapshot.textContent).toContain('Seoul - Nami - Everland 5N4D')
    expect(snapshot.textContent).toContain('Hà Nội')
    expect(snapshot.textContent).toContain('20/11/2026')
    expect(snapshot.textContent).toContain('2 khách')
    expect(snapshot.textContent).toContain('Tour ghép đoàn')
    expect(snapshot.textContent).toContain('12.000.000')

    // Test private tour mode
    const PrivateConsumer = () => {
      const context = useTourDepartureSelection()
      return (
        <div>
          <button onClick={() => context.setIsPrivateTour(true)} type="button">
            Set Private
          </button>
          <RetailTourConsultationDialog
            isOpen={true}
            nextDeparture={sampleDeparture}
            onClose={handleClose}
            tour={baseTour}
          />
        </div>
      )
    }

    rerender(
      <TourDepartureSelectionProvider
        departures={[sampleDeparture]}
        initialDeparture={sampleDeparture}
      >
        <PrivateConsumer />
      </TourDepartureSelectionProvider>,
    )

    fireEvent.click(screen.getByText('Set Private'))

    await waitFor(() => {
      const updatedSnapshot = document.querySelector('[data-od-id="consultation-snapshot"]')!
      expect(updatedSnapshot.textContent).toContain('Tour riêng thiết kế')
      expect(updatedSnapshot.textContent).toContain('Tour riêng thiết kế theo lịch hẹn')
      expect(updatedSnapshot.textContent).toContain('Liên hệ tư vấn')
    })
  })

  it('copies tour requirements to clipboard and shows success feedback', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    })

    render(
      <TourDepartureSelectionProvider
        departures={[sampleDeparture]}
        initialDeparture={sampleDeparture}
      >
        <RetailTourConsultationDialog
          isOpen={true}
          nextDeparture={sampleDeparture}
          onClose={() => {}}
          tour={baseTour}
        />
      </TourDepartureSelectionProvider>,
    )

    await waitFor(() => {
      expect(document.querySelector('[data-od-id="consultation-copy-btn"]')).toBeTruthy()
    })

    const copyBtn = document.querySelector('[data-od-id="consultation-copy-btn"]')!
    fireEvent.click(copyBtn)

    expect(writeTextMock).toHaveBeenCalledTimes(1)
    const copiedText = writeTextMock.mock.calls[0][0]
    expect(copiedText).toContain('[YÊU CẦU TƯ VẤN TOUR WINGSGO]')
    expect(copiedText).toContain('• Tour: Seoul - Nami - Everland 5N4D')
    expect(copiedText).toContain('• Nơi khởi hành: Hà Nội')
    expect(copiedText).toContain('• Ngày đi: 20/11/2026')
    expect(copiedText).toContain('• Số lượng khách: 2 khách')
    expect(copiedText).toContain('• Hình thức: Tour ghép đoàn')
    expect(copiedText).toContain('• Đơn giá niêm yết tham khảo: ')
    expect(copiedText).toContain('12.000.000')

    await waitFor(() => {
      expect(document.querySelector('[data-od-id="consultation-copy-success"]')).toBeTruthy()
    })
  })

  it('renders direct contact channels and canonical inquiry form CTA with query parameters', async () => {
    render(
      <TourDepartureSelectionProvider
        departures={[sampleDeparture]}
        initialDeparture={sampleDeparture}
      >
        <RetailTourConsultationDialog
          isOpen={true}
          nextDeparture={sampleDeparture}
          onClose={() => {}}
          tour={baseTour}
        />
      </TourDepartureSelectionProvider>,
    )

    await waitFor(() => {
      expect(document.querySelector('[data-od-id="consultation-hotline-btn"]')).toBeTruthy()
    })

    const hotline = document.querySelector('[data-od-id="consultation-hotline-btn"]')!
    expect(hotline.getAttribute('href')).toBe('tel:0948786775')

    const zalo = document.querySelector('[data-od-id="consultation-zalo-btn"]')!
    expect(zalo.getAttribute('href')).toBe('https://zalo.me/4142059657526524531')

    const formCta = document.querySelector('[data-od-id="consultation-form-cta"]')!
    const formHref = formCta.getAttribute('href') || ''
    expect(formHref).toContain('/lien-he')
    expect(formHref).toContain('tourId=105')
    expect(formHref).toContain('tour=seoul-nami-everland-5n4d')
    expect(formHref).toContain('departureId=101')
    expect(formHref).toContain('departureDate=2026-11-20')
    expect(formHref).toContain('guests=2')
    expect(formHref).toContain('source=retail-modal')
  })

  it('focus return: restores focus to trigger element upon closing dialog', async () => {
    const TriggerWrapper = () => {
      const [isOpen, setIsOpen] = useState(false)
      return (
        <div>
          <button
            data-od-id="test-trigger"
            onClick={() => setIsOpen(true)}
            type="button"
          >
            Mở tư vấn
          </button>
          <RetailTourConsultationDialog
            isOpen={isOpen}
            nextDeparture={sampleDeparture}
            onClose={() => setIsOpen(false)}
            tour={baseTour}
          />
        </div>
      )
    }

    render(
      <TourDepartureSelectionProvider
        departures={[sampleDeparture]}
        initialDeparture={sampleDeparture}
      >
        <TriggerWrapper />
      </TourDepartureSelectionProvider>,
    )

    const trigger = document.querySelector<HTMLButtonElement>('[data-od-id="test-trigger"]')!
    trigger.focus()
    expect(document.activeElement).toBe(trigger)

    fireEvent.click(trigger)

    const dialog = document.querySelector<HTMLDialogElement>('[data-od-id="tour-consultation-dialog"]')!
    expect(dialog.open).toBe(true)

    const closeBtn = document.querySelector<HTMLButtonElement>('[data-od-id="consultation-close-btn"]')!
    fireEvent.click(closeBtn)

    expect(dialog.open).toBe(false)
    expect(document.activeElement).toBe(trigger)
  })

  it('existing retail CTA/dialog suite: integrates seamlessly with TourDetailPage trigger rail', async () => {
    const resolvedData: TourResolvedData = {
      departures: [sampleDeparture],
      featuredDepartures: [],
      nextDeparture: sampleDeparture,
      sectionOrder: ['hero'],
      sectionVisibility: ['hero'],
      variants: [],
      tour: baseTour,
    }

    render(
      <TourDetailPage
        data={resolvedData}
        hotlines={[{ raw: '0919000000', normalized: '0919000000', href: 'tel:0919000000' }]}
        locale="vi"
        siteCode="wings-go"
      />,
    )

    const trigger = document.querySelector('[data-od-id="tour-decision-consultation-trigger"]')!
    expect(trigger).toBeTruthy()

    const dialog = document.querySelector<HTMLDialogElement>('[data-od-id="tour-consultation-dialog"]')!
    expect(dialog).toBeTruthy()
    expect(dialog.open).toBe(false)

    fireEvent.click(trigger)

    await waitFor(() => {
      expect(dialog.open).toBe(true)
    })

    await waitFor(() => {
      expect(document.querySelector('[data-od-id="consultation-snapshot"]')).toBeTruthy()
    })

    expect(Array.from(dialog.querySelectorAll('a[href^="tel:"]'), (link) => link.getAttribute('href')))
      .toEqual(['tel:0919000000'])
  })
})
