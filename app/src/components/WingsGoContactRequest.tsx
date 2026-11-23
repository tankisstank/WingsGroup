'use client'

import type { Form as FormType } from '@payloadcms/plugin-form-builder/types'
import React, { useEffect, useState } from 'react'

import { FormBlock } from '@/blocks/Form/Component'
import { appendTourEnquiryContextParams, type TourEnquiryContext } from '@/tours/enquiryContext'
import { useSiteAPIPath } from '@/utilities/useSitePath'
import { getTourInquiryPath } from '@/tours/utils'
import { SiteLink } from '@/components/SiteLink'
import { WingsGoHoldRequest } from './WingsGoHoldRequest'
import { holdCopy, holdIdentity, type PendingHolds } from './WingsGoHoldRequest/model'
import type { HotlineItem } from '@/utilities/siteHotlines'
import { X } from 'lucide-react'

export const WingsGoContactRequest = ({
  context,
  locale,
  active,
  pending,
  onClose,
  onDismiss,
  hotlines,
}: {
  context: TourEnquiryContext
  locale?: string | null
  active: boolean
  pending: PendingHolds
  onClose: () => void
  onDismiss: () => void
  hotlines: HotlineItem[]
}) => {
  const [config, setConfig] = useState<{ form: FormType; context: TourEnquiryContext } | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [soldOut, setSoldOut] = useState<TourEnquiryContext | null>(null)
  const toSiteAPIPath = useSiteAPIPath()
  const isEnglish = locale === 'en'
  const loadActive = context.intent === 'hold-seat' ? active : true

  useEffect(() => {
    if (!loadActive) return
    const controller = new AbortController()
    const timer = setTimeout(() => { controller.abort(); setFailed(true) }, 12_000)
    const query = new URLSearchParams()
    query.set('locale', locale === 'en' ? 'en' : 'vi')
    appendTourEnquiryContextParams(query, context)
    setFailed(false)
    setSoldOut(null)
    if (context.intent === 'hold-seat') setConfig(null)
    const load = async () => {
      try {
        const response = await fetch(toSiteAPIPath(`/api/wingsgo-contact-form?${query}`), {
          cache: 'no-store',
          signal: controller.signal,
        })
        const result = await response.json()
        if (response.status === 409 && result.code === 'departure_sold_out') {
          if (!controller.signal.aborted) setSoldOut(result.context)
          return
        }
        if (!response.ok) throw new Error('Contact form unavailable')
        if (!controller.signal.aborted) setConfig(result)
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      } finally {
        clearTimeout(timer)
      }
    }
    void load()
    return () => { clearTimeout(timer); controller.abort() }
  }, [attempt, context, locale, toSiteAPIPath, loadActive])

  if (context.intent === 'hold-seat') {
    const restored = pending.current.get(holdIdentity(context))
    const copy = holdCopy[isEnglish ? 'en' : 'vi']
    if (config || restored || soldOut) return <WingsGoHoldRequest
      active={active} context={restored?.context || soldOut || config?.context || context}
      form={config?.form || null} hotlines={hotlines} locale={isEnglish ? 'en' : 'vi'}
      onClose={onClose} onDismiss={onDismiss} pending={pending} soldOut={Boolean(soldOut && !restored)}
    />
    return <div className="wingsgo-hold">
      <div className="hold-header">
        <h2 id="site-contact-title" tabIndex={-1}>{copy.initial[0]}</h2>
        <button aria-label={copy.close} className="hold-close" onClick={onClose} type="button"><X aria-hidden="true" /></button>
      </div>
      <p className="hold-lead" id="site-contact-description">{copy.initial[1]}</p>
      <p role={failed ? 'alert' : 'status'}>{failed ? copy.loadError : copy.loading}</p>
      {failed ? <>
        <button className="hold-primary" onClick={() => setAttempt((value) => value + 1)} type="button">{copy.reload}</button>
        <SiteLink className="block text-center underline" href={getTourInquiryPath({ ...context, intent: 'inquiry' })}>
          {isEnglish ? 'Ask about this departure' : 'Hỏi về đợt khởi hành này'}
        </SiteLink>
      </> : null}
    </div>
  }

  if (failed) {
    return (
      <div className="mt-4" role="alert">
        <p>
          {isEnglish
            ? 'The form is unavailable. Your request has not been sent.'
            : 'Chưa tải được biểu mẫu. Yêu cầu của bạn chưa được gửi.'}
        </p>
        <button
          className="mt-2 min-h-11 underline"
          onClick={() => setAttempt((value) => value + 1)}
          type="button"
        >
          {isEnglish ? 'Try again' : 'Thử lại'}
        </button>
      </div>
    )
  }
  if (!config)
    return (
      <p className="mt-4" role="status">
        {isEnglish ? 'Loading form…' : 'Đang tải biểu mẫu…'}
      </p>
    )

  const departureDay = config.context.departureDate
  const formattedDay = departureDay
    ? new Intl.DateTimeFormat(isEnglish ? 'en-GB' : 'vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh',
      }).format(new Date(`${departureDay}T00:00:00Z`))
    : null

  return (
    <div className="mt-4">
      {config.context.tourTitle ? (
        <p className="font-semibold">{config.context.tourTitle}</p>
      ) : null}
      {formattedDay ? (
        <p>
          {isEnglish ? 'Departure' : 'Khởi hành'}: {formattedDay}
        </p>
      ) : null}
      <FormBlock
        anchorId={null}
        compact
        enableIntro={false}
        enquiryContext={config.context}
        form={config.form}
        formOdId="wingsgo-contact-request"
        presentation="minimal"
        siteCode="wings-go"
        successMessage={
          isEnglish
            ? 'Request received. WingsGo will contact you to confirm availability.'
            : 'Đã nhận yêu cầu. WingsGo sẽ liên hệ xác nhận chỗ'
        }
      />
    </div>
  )
}
