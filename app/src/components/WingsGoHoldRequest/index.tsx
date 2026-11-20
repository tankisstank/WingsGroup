'use client'

import React, { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import type { Form as FormType } from '@payloadcms/plugin-form-builder/types'
import { CircleAlert, CircleCheck, LoaderCircle, Minus, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import RichText from '@/components/RichText'
import type { DefaultTypedEditorState } from '@payloadcms/richtext-lexical'
import { TurnstileWidget } from '@/blocks/Form/TurnstileWidget'
import type { TourEnquiryContext } from '@/tours/enquiryContext'
import type { HotlineItem } from '@/utilities/siteHotlines'
import { formatHotlineDisplay } from '@/utilities/siteHotlines'
import { formatHoldDate, holdCopy, type PendingHolds } from './model'
import { useHoldRequest } from './useHoldRequest'
import { isWingsGoContactConsent } from '@/lead-capture/wingsGoContactForm'
import './style.css'

export function WingsGoHoldRequest({ context, form, locale, active, pending, onClose, onDismiss, hotlines, soldOut = false }: {
  context: TourEnquiryContext
  form: FormType | null
  locale: 'vi' | 'en'
  active: boolean
  pending: PendingHolds
  onClose: () => void
  onDismiss: () => void
  hotlines: HotlineItem[]
  soldOut?: boolean
}) {
  const request = useHoldRequest({ context, form, locale, active, pending })
  const { methods, receipt, checking, notice } = request
  const state = soldOut && request.state === 'initial' ? 'unavailable' : request.state
  const copy = holdCopy[locale]
  const heading = useRef<HTMLHeadingElement>(null)
  const router = useRouter()
  const controls = form?.fields || []
  const nameField = controls.find((field) => 'name' in field && ['full-name', 'name'].includes(field.name))
  const name = nameField && 'name' in nameField ? nameField.name : 'full-name'
  const checkboxes = controls
    .filter((field) => field.blockType === 'checkbox')
    .filter((field) => !isWingsGoContactConsent(field))
  const errors = methods.formState.errors
  const isForm = ['initial', 'invalid', 'sending', 'error'].includes(state)
  const busy = state === 'sending' || checking
  const [title, lead] = copy[state]
  const summary = receipt || request.snapshotContext

  useEffect(() => {
    if (!active || state === 'invalid') return
    heading.current?.focus({ preventScroll: true })
    const dialog = heading.current?.closest('dialog')
    if (dialog) dialog.scrollTop = 0
  }, [active, state])

  const returnToSchedule = () => {
    if (state === 'unavailable') router.refresh()
    onDismiss()
  }
  const fieldError = (field: string) => errors[field]
    ? <p className="hold-error" id={`hold-${field}-error`}>{String(errors[field]?.message || copy.consentError)}</p>
    : null
  const fieldARIA = (field: string) => ({
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `hold-${field}-error` : undefined,
  })

  return <div className="wingsgo-hold" data-hold-state={state}>
    {!isForm && state !== 'discard' ? <div className={`hold-symbol ${state === 'success' ? '' : 'hold-symbol-warning'}`} aria-hidden="true">
      {state === 'success' ? <CircleCheck /> : <CircleAlert />}
    </div> : null}
    <div className="hold-header">
      <h2 id="site-contact-title" ref={heading} tabIndex={-1}>{title}</h2>
      <button aria-label={copy.close} className="hold-close" disabled={busy} onClick={onClose} type="button"><X aria-hidden="true" /></button>
    </div>
    <p className="hold-lead" id="site-contact-description">{lead}</p>
    {state !== 'discard' ? <section aria-label={locale === 'vi' ? 'Đợt khởi hành đã chọn' : 'Selected departure'} className="hold-summary">
      <strong>{summary.tourTitle || context.tourTitle}</strong>
      <dl>
        <div><dt>{copy.date}</dt><dd>{formatHoldDate(summary.departureDate)}</dd></div>
        {!isForm ? <div><dt>{copy.guests}</dt><dd>{receipt?.guests || request.snapshotContext.guests || 1} {copy.guestsUnit}</dd></div> : null}
        {receipt && state === 'success' ? <div><dt>{copy.phone}</dt><dd>{receipt.phoneMasked}</dd></div> : null}
      </dl>
    </section> : null}
    {isForm && form ? <form aria-busy={busy} noValidate onSubmit={request.submit}>
      {state === 'error' ? <div className="hold-notice" role="alert"><strong>{copy.error[0]}</strong><p>{copy.error[1]}</p></div> : null}
      {notice ? <p className="hold-notice" role="alert">{copy[notice]}</p> : null}
      <fieldset disabled={busy}>
        {controls.filter((field) => field.blockType === 'message').map((field, index) =>
          field.blockType === 'message' ? <RichText key={index} data={field.message as DefaultTypedEditorState} /> : null)}
        <div className="hold-field">
          <label htmlFor="hold-name">{copy.name} <span aria-hidden="true">*</span></label>
          <Input {...methods.register(name, { validate: (value) => Boolean(String(value).trim()) || copy.nameError })}
            {...fieldARIA(name)} aria-required autoComplete="name" id="hold-name" maxLength={200} placeholder={copy.namePlaceholder} />
          {fieldError(name)}
        </div>
        <div className="hold-field">
          <label htmlFor="hold-phone">{copy.phone} <span aria-hidden="true">*</span></label>
          <Input {...methods.register('phone', { validate: (value) => /^0\d{9}$/.test(String(value).trim()) || copy.phoneError })}
            {...fieldARIA('phone')} aria-required autoComplete="tel" id="hold-phone" inputMode="tel" maxLength={30} placeholder={copy.phonePlaceholder} type="tel" />
          {fieldError('phone')}
        </div>
        <div className="hold-guest-row">
          <div><label htmlFor="hold-guests">{copy.guests} <span aria-hidden="true">*</span></label><small>{copy.guestsHint}</small></div>
          <div className="hold-stepper">
            <button aria-label={copy.decrease} type="button" onClick={() => methods.setValue('guests', Math.max(1, Math.floor(Number(methods.getValues('guests')) || 1) - 1), { shouldDirty: true, shouldValidate: true })}><Minus aria-hidden="true" /></button>
            <Input {...methods.register('guests', { valueAsNumber: true, validate: (value) => (Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 99) || copy.guestsError })}
              {...fieldARIA('guests')} aria-required id="hold-guests" inputMode="numeric" min={1} max={99} step={1} type="number" />
            <button aria-label={copy.increase} type="button" onClick={() => methods.setValue('guests', Math.min(99, Math.floor(Number(methods.getValues('guests')) || 0) + 1), { shouldDirty: true, shouldValidate: true })}><Plus aria-hidden="true" /></button>
          </div>
        </div>
        {fieldError('guests')}
        {checkboxes.map((field) => <React.Fragment key={field.name}>
          <label className="hold-consent" htmlFor={`hold-${field.name}`}>
            <input {...methods.register(field.name, { validate: (value) => !field.required || value === true || copy.consentError })}
              {...fieldARIA(field.name)} aria-required={Boolean(field.required)} id={`hold-${field.name}`} type="checkbox" />
            <span>{field.label}{field.required ? ' *' : ''}</span>
          </label>
          {fieldError(field.name)}
        </React.Fragment>)}
        <div className="sr-only" aria-hidden="true"><label htmlFor="hold-website">Website</label><input autoComplete="off" id="hold-website" onChange={(event) => request.setHoneypot(event.target.value)} tabIndex={-1} value={request.honeypot} /></div>
      </fieldset>
      {request.challenge ? <TurnstileWidget key={request.challengeAttempt} onToken={request.setToken} siteKey={request.challenge} /> : null}
      <Button className="hold-primary" disabled={busy || Boolean(request.challenge && !request.token)} size="clear" type="submit">
        {busy ? <LoaderCircle aria-hidden="true" className="hold-spinner" /> : null}
        {busy ? copy.sendingAction : state === 'error' ? copy.retry : copy.send}
      </Button>
      <p className="hold-note" role="status">{busy ? copy.wait : copy.note}</p>
    </form> : !isForm ? <div aria-busy={checking} className="hold-outcome">
      <div aria-live="polite" className="hold-next">
        <strong>{state === 'success' ? copy.next : state === 'uncertain' ? copy.unknown : state === 'unavailable' ? copy.alternative : copy.unsent}</strong>
        <p>{state === 'success' ? copy.nextDetail : state === 'uncertain' ? copy.unknownDetail : state === 'unavailable' ? copy.alternativeDetail : copy.unsentDetail}</p>
      </div>
      <Button className="hold-primary" disabled={checking} onClick={state === 'discard' ? request.continueDraft : state === 'uncertain' ? request.check : returnToSchedule} size="clear" type="button">
        {checking ? copy.checking : state === 'discard' ? copy.continue : state === 'uncertain' ? copy.check : state === 'unavailable' ? copy.viewSchedule : copy.back}
      </Button>
      {state === 'discard' || state === 'uncertain' ? <Button className="hold-secondary" disabled={checking} onClick={() => {
        if (state === 'discard') request.discard()
        onDismiss()
      }} size="clear" type="button" variant="outline">{state === 'discard' ? copy.discardAction : copy.back}</Button> : null}
    </div> : null}
    {(isForm || state === 'uncertain') && state !== 'sending' ? <details className="hold-support">
      <summary>{copy.support}</summary>
      <p>{state === 'uncertain' ? copy.unknownSupport : copy.nextDetail}</p>
      {hotlines.map((hotline) => <a href={hotline.href} key={hotline.normalized}>{hotline.label ? `${hotline.label}: ` : ''}{formatHotlineDisplay(hotline.normalized)}</a>)}
    </details> : null}
  </div>
}
