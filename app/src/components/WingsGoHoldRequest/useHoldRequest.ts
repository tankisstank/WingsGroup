'use client'

import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import type { Form as FormType } from '@payloadcms/plugin-form-builder/types'
import type { TourEnquiryContext } from '@/tours/enquiryContext'
import type { LeadSubmissionRequest } from '@/lead-capture/types'
import { readWingsGoRememberedContact, rememberWingsGoContact } from '@/lead-capture/wingsGoRememberedContact'
import { isWingsGoContactConsent } from '@/lead-capture/wingsGoContactForm'
import { useSiteAPIPath } from '@/utilities/useSitePath'
import { holdIdentity, isHoldReceipt, type HoldAttempt, type HoldReceipt, type HoldState, type PendingHolds } from './model'

export const HOLD_REQUEST_TIMEOUT = 15_000
export type HoldValues = Record<string, string | boolean | number>

export function useHoldRequest({ context, form, pending, active, locale }: {
  context: TourEnquiryContext
  form: FormType | null
  pending: PendingHolds
  active: boolean
  locale: 'vi' | 'en'
}) {
  const identity = holdIdentity(context)
  const restored = pending.current.get(identity)
  const guestField = form?.fields?.find((field) => 'name' in field && field.name === 'guests')
  const cmsGuests = Number(guestField && 'defaultValue' in guestField ? guestField.defaultValue : 1)
  const initialGuests = context.guests || (Number.isInteger(cmsGuests) && cmsGuests >= 1 && cmsGuests <= 99 ? cmsGuests : 1)
  const getDefaults = (): HoldValues => {
    if (restored) {
      return Object.fromEntries(restored.body.submissionData.map(({ field, value }) => [field, value]))
    }
    const contact: Partial<Record<string, string>> = readWingsGoRememberedContact()
    return Object.fromEntries((form?.fields || []).flatMap((field) => 'name' in field && !isWingsGoContactConsent(field) ? [[field.name,
      field.name === 'guests' ? initialGuests : field.blockType === 'checkbox' ? false : contact[field.name] ?? '',
    ]] : []))
  }
  const [initialDefaults] = useState(getDefaults)
  const methods = useForm<HoldValues>({ defaultValues: initialDefaults, shouldFocusError: true })
  const [state, setState] = useState<HoldState>(restored ? 'uncertain' : 'initial')
  const [receipt, setReceipt] = useState<HoldReceipt | null>(null)
  const [checking, setChecking] = useState(false)
  const [notice, setNotice] = useState<'verification' | 'rate' | null>(null)
  const [challenge, setChallenge] = useState('')
  const [challengeAttempt, setChallengeAttempt] = useState(0)
  const [token, setToken] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const attempt = useRef<HoldAttempt | null>(restored || null)
  const fingerprint = useRef(restored ? JSON.stringify({
    context: restored.body.context, formId: restored.body.formId,
    locale: restored.body.locale, submissionData: restored.body.submissionData,
  }) : '')
  const busy = useRef(false)
  const generation = useRef(0)
  const controller = useRef<AbortController | null>(null)
  const previousState = useRef<HoldState>('initial')
  const toAPIPath = useSiteAPIPath()

  useEffect(() => () => {
    generation.current += 1
    controller.current?.abort()
  }, [])

  useEffect(() => {
    if (active || state === 'uncertain') return
    if (state === 'success') {
      methods.reset(getDefaults())
      attempt.current = null
      fingerprint.current = ''
      setReceipt(null)
      setChallenge('')
      setToken('')
      setState('initial')
    }
    // Reset only completed requests; unresolved attempts live in the parent map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  useEffect(() => {
    const dialog = document.getElementById('site-contact-dialog')
    const onClose = (event: Event) => {
      if (busy.current) {
        event.preventDefault()
      } else if (state === 'discard') {
        event.preventDefault()
        setState(previousState.current)
      } else if (['initial', 'invalid', 'error'].includes(state) && methods.formState.isDirty) {
        event.preventDefault()
        previousState.current = state
        setState('discard')
      }
    }
    dialog?.addEventListener('wingsgo-hold-close', onClose)
    return () => dialog?.removeEventListener('wingsgo-hold-close', onClose)
  }, [methods.formState.isDirty, state])

  const perform = async (snapshot: HoldAttempt, statusOnly: boolean) => {
    if (busy.current) return
    busy.current = true
    setNotice(null)
    setChecking(statusOnly)
    setState(statusOnly ? 'uncertain' : 'sending')
    const current = ++generation.current
    const abort = new AbortController()
    controller.current = abort
    const isCurrent = () => current === generation.current && !abort.signal.aborted
    const timeout = setTimeout(() => {
      abort.abort()
      if (current === generation.current) {
        busy.current = false
        setChecking(false)
        setState('uncertain')
      }
    }, HOLD_REQUEST_TIMEOUT)
    const request = (lookup: boolean) => fetch(toAPIPath(`/api/lead-submissions${lookup ? '?mode=status' : ''}`), {
      method: 'POST', cache: 'no-store', signal: abort.signal,
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(snapshot.body),
    })
    try {
      if (!statusOnly) {
        const response = await request(false)
        const body = await response.json()
        if (!isCurrent()) return
        if (response.status === 422 && body.status === 'not_saved' && body.code === 'invalid_hold_fields') {
          pending.current.delete(identity)
          setState('error')
          return
        }
        if (response.status === 409 && body.code === 'departure_sold_out' &&
          String(body.context?.departureId) === String(snapshot.context.departureId) &&
          String(body.context?.tourId) === String(snapshot.context.tourId)) {
          pending.current.delete(identity)
          setState('unavailable')
          return
        }
        if ((response.status === 403 && body.challengeRequired && typeof body.siteKey === 'string') || response.status === 429) {
          pending.current.delete(identity)
          if (response.status === 403) {
            setChallenge(body.siteKey)
            setChallengeAttempt((value) => value + 1)
            setToken('')
          }
          setNotice(response.status === 403 ? 'verification' : 'rate')
          setState('initial')
          return
        }
        if (!response.ok || body.status !== 'accepted') {
          setState('uncertain')
          return
        }
      }
      const response = await request(true)
      const body = await response.json()
      if (!isCurrent()) return
      if (response.ok && body.status === 'saved' && isHoldReceipt(body.receipt) &&
        body.receipt.departureId === String(snapshot.context.departureId) &&
        body.receipt.tourId === String(snapshot.context.tourId)) {
        pending.current.delete(identity)
        rememberWingsGoContact(snapshot.body.submissionData)
        setReceipt(body.receipt)
        setState('success')
      } else if (response.ok && body.status === 'not_saved' && body.code === 'invalid_hold_fields') {
        pending.current.delete(identity)
        setState('error')
      } else {
        setState('uncertain')
      }
    } catch {
      if (isCurrent()) setState('uncertain')
    } finally {
      clearTimeout(timeout)
      if (current === generation.current) {
        busy.current = false
        setChecking(false)
      }
    }
  }

  const submit = methods.handleSubmit((values) => {
    if (!form || busy.current || state === 'uncertain' || (challenge && !token)) return
    const { tourTitle: _title, ...sourceContext } = context
    const body = {
      context: {
        ...sourceContext, tourId: String(context.tourId), departureId: String(context.departureId),
        departureDate: context.departureDate || undefined, source: context.source || undefined,
        tourSlug: context.tourSlug || undefined, guests: Number(values.guests),
      },
      formId: form.id, locale,
      submissionData: Object.entries(values).map(([field, value]) => ({ field, value: typeof value === 'string' ? value.trim() : value })),
    }
    const nextFingerprint = JSON.stringify(body)
    if (!attempt.current || nextFingerprint !== fingerprint.current) {
      attempt.current = { body: { ...body, idempotencyKey: crypto.randomUUID() } as LeadSubmissionRequest, context: { ...context, guests: Number(values.guests) } }
      fingerprint.current = nextFingerprint
    }
    const snapshot = { ...attempt.current, body: { ...attempt.current.body, honeypot, turnstileToken: token || undefined } }
    attempt.current = snapshot
    pending.current.set(identity, snapshot)
    void perform(snapshot, false)
  }, () => setState('invalid'))

  return {
    methods, state, setState, receipt, checking, notice, challenge, challengeAttempt, setToken, token, honeypot, setHoneypot,
    submit, snapshotContext: attempt.current?.context || context,
    check: () => { if (attempt.current) void perform(attempt.current, true) },
    continueDraft: () => setState(previousState.current),
    discard: () => {
      methods.reset(getDefaults())
      attempt.current = null
      fingerprint.current = ''
      pending.current.delete(identity)
      setState('initial')
    },
  }
}
