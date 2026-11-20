'use client'

import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'

import { ProtectedEmailLink } from './ProtectedEmailLink'
import type { HotlineItem } from '@/utilities/siteHotlines'
import { formatHotlineDisplay, resolveSiteHotlines } from '@/utilities/siteHotlines'
import { getSharedZaloCTA } from '@/utilities/sharedConsultationChannels'
import {
  appendTourEnquiryContextParams,
  readSafeTourEnquiryContext,
  sanitizeContextSource,
  type TourEnquiryContext,
} from '@/tours/enquiryContext'
import { useSitePath } from '@/utilities/useSitePath'
import { holdCopy, holdIdentity, type HoldAttempt } from './WingsGoHoldRequest/model'
import './WingsGoHoldRequest/style.css'

const ContactRequestFallback = ({ context, locale, onClose }: {
  context: TourEnquiryContext
  locale?: string | null
  onClose: () => void
}) => {
  const toSitePath = useSitePath()
  const isVi = locale === 'vi'
  const copy = holdCopy[isVi ? 'vi' : 'en']
  const query = new URLSearchParams()
  appendTourEnquiryContextParams(query, context)
  return <div className="p-4">
    {context.intent === 'hold-seat' ? (
      <div className="hold-header">
        <h2 id="site-contact-title" tabIndex={-1}>{copy.initial[0]}</h2>
        <button aria-label={copy.close} className="hold-close" onClick={onClose} type="button">×</button>
      </div>
    ) : null}
    <p id="site-contact-description" role="alert">{copy.loadError}</p>
    <a className="underline" href={toSitePath(`/lien-he?${query}`)}>
      {isVi ? 'Mở trang liên hệ' : 'Open contact page'}
    </a>
  </div>
}

const WingsGoContactRequest = lazy(() => import('./WingsGoContactRequest').then(
  (module) => ({ default: module.WingsGoContactRequest }),
  () => ({ default: ContactRequestFallback }),
))

type Props = { locale?: string | null; siteCode?: string | null; hotlines?: HotlineItem[] }

export const SiteContactFab: React.FC<Props> = ({ locale, siteCode, hotlines }) => {
  const [open, setOpen] = useState(false)
  const [clientReady, setClientReady] = useState(false)
  const [footerVisible, setFooterVisible] = useState(false)
  const [requestContext, setRequestContext] = useState<TourEnquiryContext | null>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const toSitePath = useSitePath()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const wasOpenRef = useRef(false)
  const pendingHolds = useRef(new Map<string, HoldAttempt>())
  const isSupportedSite = siteCode === 'wings-go' || siteCode === 'wing-side'
  const isVi = locale === 'vi'
  const isWingsGo = siteCode === 'wings-go'
  const isHold = isWingsGo && requestContext?.intent === 'hold-seat'
  const copy = holdCopy[isVi ? 'vi' : 'en']
  const requestClose = useCallback(() => {
    if (isHold && dialogRef.current?.dispatchEvent(new Event('wingsgo-hold-close', { cancelable: true })) === false) return
    setOpen(false)
  }, [isHold])
  const contactPath = siteCode === 'wing-side' ? '/contact-us' : '/lien-he'
  const sharedZalo = isWingsGo ? getSharedZaloCTA(siteCode, locale) : null
  const resolvedHotlines =
    hotlines !== undefined ? hotlines : resolveSiteHotlines(undefined, siteCode)

  useEffect(() => setClientReady(true), [])

  useEffect(() => {
    if (!isWingsGo) return
    const openRequest = (event: MouseEvent) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return
      const link =
        event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
      if (
        !link ||
        link.closest('#site-contact-dialog') ||
        link.target === '_blank' ||
        link.hasAttribute('download')
      )
        return
      const url = new URL(link.href, window.location.href)
      if (url.origin !== window.location.origin || !/\/lien-he\/?$/.test(url.pathname)) return
      if (link.closest('nav') && !url.searchParams.has('intent')) return
      if (!url.searchParams.has('intent') && !link.hasAttribute('data-wingsgo-contact')) return
      if (link.hasAttribute('data-tour-consultation-trigger')) return
      const context = readSafeTourEnquiryContext(url.searchParams)
      const pending = pendingHolds.current.get(holdIdentity(context))
      event.preventDefault()
      event.stopPropagation()
      openerRef.current = link
      setRequestContext({
        ...(pending?.context || context),
        intent: pending ? 'hold-seat' : context.intent || 'contact',
        source: pending?.context.source || context.source || sanitizeContextSource(link.dataset.wingsgoContact) || 'page-cta',
      })
      setOpen(true)
    }
    document.addEventListener('click', openRequest, true)
    return () => document.removeEventListener('click', openRequest, true)
  }, [isWingsGo])

  useEffect(() => {
    if (!isWingsGo || typeof IntersectionObserver === 'undefined') return
    const footer = document.querySelector('footer.site-footer')
    if (!footer) return
    const observer = new IntersectionObserver(([entry]) => {
      setFooterVisible(entry.isIntersecting)
    })
    observer.observe(footer)
    return () => observer.disconnect()
  }, [isWingsGo])

  useEffect(() => {
    if (!open) {
      const dialog = dialogRef.current
      if (dialog?.open) {
        if (typeof dialog.close === 'function') dialog.close()
        else dialog.removeAttribute('open')
      }
      if (wasOpenRef.current) {
        wasOpenRef.current = false
        const focusTarget =
          openerRef.current?.isConnected && !openerRef.current.matches(':disabled, [aria-disabled="true"]') && openerRef.current !== triggerRef.current
            ? openerRef.current
            : isHold
              ? document.querySelector<HTMLElement>('#tour-departure-panel, main h1') || triggerRef.current
              : isWingsGo && footerVisible
              ? document.querySelector<HTMLAnchorElement>('footer .wingsgo-footer__phone')
              : triggerRef.current
        if (focusTarget && !focusTarget.matches('a,button,input,select,[tabindex]')) focusTarget.setAttribute('tabindex', '-1')
        ;(focusTarget || triggerRef.current)?.focus({ preventScroll: true })
      }
      return
    }
    wasOpenRef.current = true
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
    }
    if (isHold) dialogRef.current?.querySelector<HTMLElement>('#site-contact-title')?.focus()
    else dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleDialogKeys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        requestClose()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable?.length) return
      const visible = Array.from(focusable).filter(
        (element) => !element.closest('[hidden], [aria-hidden="true"]') && !element.matches(':disabled') &&
          (!element.closest('details:not([open])') || element.tagName === 'SUMMARY'),
      )
      const first = visible[0]
      const last = visible[visible.length - 1]
      if (!dialogRef.current?.contains(document.activeElement)) {
        event.preventDefault()
        ;(event.shiftKey ? last : first)?.focus()
        return
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', handleDialogKeys)
    return () => {
      document.removeEventListener('keydown', handleDialogKeys)
      document.body.style.overflow = previousOverflow
    }
  }, [open, footerVisible, isWingsGo, isHold, requestClose])

  if (!isSupportedSite) return null

  return (
    <>
      <button
        aria-expanded={open}
        data-client-ready={clientReady ? 'true' : 'false'}
        aria-controls="site-contact-dialog"
        aria-haspopup="dialog"
        className="fixed bottom-20 right-4 sm:bottom-5 sm:right-5 z-[80] rounded-full bg-[var(--site-brand)] px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-semibold text-white shadow-xl transition hover:scale-[1.02]"
        hidden={isWingsGo && footerVisible && !open}
        onClick={() => {
          openerRef.current = triggerRef.current
          if (isWingsGo) setRequestContext({ intent: 'contact', source: 'contact-widget' })
          setOpen(true)
        }}
        ref={triggerRef}
        type="button"
      >
        {isVi ? 'Liên hệ' : 'Contact us'}
      </button>
      {open || requestContext ? (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-end bg-slate-950/35 p-3 sm:items-center sm:justify-center sm:p-5"
          hidden={!open}
          onClick={(event) => {
            if (event.target === event.currentTarget) requestClose()
          }}
        >
          <dialog
            aria-labelledby="site-contact-title"
            aria-describedby={isHold ? 'site-contact-description' : undefined}
            aria-modal="true"
            className={isHold ? 'wingsgo-hold-dialog fixed inset-0 m-auto overflow-y-auto bg-white shadow-2xl backdrop:bg-slate-950/35' : 'fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl border-0 bg-white p-4 text-slate-950 shadow-2xl backdrop:bg-slate-950/35 sm:max-h-[calc(100dvh-2.5rem)] sm:p-6'}
            id="site-contact-dialog"
            ref={dialogRef}
            role="dialog"
            onCancel={(event) => {
              event.preventDefault()
              requestClose()
            }}
            onClick={(event) => {
              if (event.target !== event.currentTarget) return
              const bounds = event.currentTarget.getBoundingClientRect()
              if (
                event.clientX < bounds.left ||
                event.clientX > bounds.right ||
                event.clientY < bounds.top ||
                event.clientY > bounds.bottom
              )
                requestClose()
            }}
          >
            {isHold && requestContext ? (
              <Suspense fallback={
                <div className="wingsgo-hold">
                  <div className="hold-header">
                    <h2 id="site-contact-title" tabIndex={-1}>{copy.initial[0]}</h2>
                    <button aria-label={copy.close} className="hold-close" onClick={requestClose} type="button">×</button>
                  </div>
                  <p className="hold-lead" id="site-contact-description">{copy.initial[1]}</p>
                  <p role="status">{copy.loading}</p>
                </div>
              }>
                <WingsGoContactRequest
                  active={open} context={requestContext} hotlines={resolvedHotlines}
                  key={JSON.stringify(requestContext)} locale={locale} onClose={requestClose}
                  onDismiss={() => setOpen(false)} pending={pendingHolds}
                />
              </Suspense>
            ) : <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  {isVi ? 'Kết nối trực tiếp' : 'Direct contact'}
                </p>
                <h2 className="mt-2 text-2xl font-semibold" id="site-contact-title">
                  {requestContext?.intent === 'hold-seat'
                    ? isVi
                      ? 'Yêu cầu giữ chỗ'
                      : 'Request a seat hold'
                    : requestContext?.tourId || requestContext?.tourSlug
                      ? isVi
                        ? 'Hỏi về tour'
                        : 'Tour enquiry'
                      : isVi
                        ? 'Bạn cần hỗ trợ?'
                        : 'How can we help?'}
                </h2>
              </div>
              <button
                aria-label={isVi ? 'Đóng' : 'Close'}
                autoFocus
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)]"
                onClick={() => setOpen(false)}
                type="button"
              >
                ×
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              {isVi
                ? isWingsGo
                  ? 'Đội ngũ WingsGo luôn sẵn sàng hỗ trợ bạn chọn tour và lịch khởi hành phù hợp.'
                  : 'Đội ngũ WingsSide sẽ tiếp nhận và phản hồi nhu cầu của bạn.'
                : isWingsGo
                  ? 'The WingsGo team is ready to help with tours and departure dates.'
                  : 'The WingsSide team will receive your request and follow up.'}
            </p>
            {isWingsGo && requestContext ? (
              <Suspense fallback={<p className="mt-4" role="status">{copy.loading}</p>}>
                <WingsGoContactRequest
                  active={open}
                  context={requestContext}
                  hotlines={resolvedHotlines}
                  key={JSON.stringify(requestContext)}
                  locale={locale}
                  onClose={requestClose}
                  onDismiss={() => setOpen(false)}
                  pending={pendingHolds}
                />
              </Suspense>
            ) : null}
            <div className="mt-5 grid gap-3">
              {isWingsGo ? (
                resolvedHotlines.map((item) => (
                  <a
                    key={item.normalized}
                    aria-label={
                      isVi
                        ? item.label
                          ? `Gọi ${item.label} ${formatHotlineDisplay(item.normalized)}`
                          : `Gọi hotline ${formatHotlineDisplay(item.normalized)}`
                        : item.label
                          ? `Call ${item.label} ${formatHotlineDisplay(item.normalized)}`
                          : `Call hotline ${formatHotlineDisplay(item.normalized)}`
                    }
                    className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 font-medium hover:border-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)]"
                    href={item.href}
                  >
                    <span aria-hidden="true">📞</span>
                    <span>
                      {item.label
                        ? `${item.label}: ${formatHotlineDisplay(item.normalized)}`
                        : formatHotlineDisplay(item.normalized)}
                    </span>
                  </a>
                ))
              ) : (
                <a
                  aria-label={isVi ? 'Gọi hotline 0912 910 101' : 'Call hotline 0912 910 101'}
                  className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 font-medium hover:border-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)]"
                  href="tel:0912910101"
                >
                  <span aria-hidden="true">📞</span>
                  <span>0912 910 101</span>
                </a>
              )}
              {sharedZalo ? (
                <a
                  aria-label={sharedZalo.ariaLabel}
                  className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 font-medium hover:border-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)]"
                  href={sharedZalo.href}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <span aria-hidden="true">💬</span>
                  <span>{sharedZalo.label}</span>
                </a>
              ) : null}
              <div className="flex min-h-12 min-w-0 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 font-medium hover:border-slate-400">
                <span aria-hidden="true">✉️</span>
                <ProtectedEmailLink
                  className="min-w-0 break-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)]"
                  email="info@wingsgroup.vn"
                />
              </div>
              <div className="flex min-h-12 min-w-0 items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 font-medium hover:border-slate-400">
                <span aria-hidden="true">💼</span>
                <ProtectedEmailLink
                  className="min-w-0 break-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)]"
                  email="sales@wingsgroup.vn"
                />
              </div>
              <a
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-slate-900 px-4 py-3 text-center font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-accent)]"
                href={toSitePath(contactPath)}
              >
                {isVi ? 'Mở trang liên hệ' : 'Open contact page'}
              </a>
            </div>
            </>}
          </dialog>
        </div>
      ) : null}
    </>
  )
}
