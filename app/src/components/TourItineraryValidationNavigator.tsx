'use client'

import { useAllFormFields, useDocumentInfo, useFormSubmitted } from '@payloadcms/ui'
import { useEffect, useMemo, useRef } from 'react'

type FormRow = { id: string; collapsed?: boolean; isLoading?: boolean }

const itineraryPath = 'itineraryDays'

const isElementVisible = (element: HTMLElement): boolean => {
  if (element.hidden) return false
  if (element.getClientRects) {
    return element.getClientRects().length > 0
  }
  return element.offsetParent !== null
}

export default function TourItineraryValidationNavigator() {
  const [fields, dispatchFields] = useAllFormFields()
  const { isEditing } = useDocumentInfo()
  const submitted = useFormSubmitted()
  const handledErrors = useRef('')
  const hasAutoExpandedFirstRowRef = useRef(false)

  const itineraryField = fields[itineraryPath] as { rows?: FormRow[] } | undefined
  const rows = useMemo(() => itineraryField?.rows || [], [itineraryField?.rows])

  // Auto-expand the first added itinerary row on a new document once initialized
  useEffect(() => {
    if (isEditing) return

    if (rows.length === 0) {
      hasAutoExpandedFirstRowRef.current = false
      return
    }

    if (rows.length === 1 && !hasAutoExpandedFirstRowRef.current) {
      const firstRow = rows[0]
      if (firstRow?.isLoading) return

      hasAutoExpandedFirstRowRef.current = true
      if (firstRow?.collapsed) {
        dispatchFields({
          type: 'SET_ROW_COLLAPSED',
          path: itineraryPath,
          updatedRows: [{ ...firstRow, collapsed: false }],
        })
      }
    }
  }, [dispatchFields, isEditing, rows])

  const errors = Object.entries(fields)
    .filter(
      ([path, field]) =>
        (path === itineraryPath || path.startsWith(`${itineraryPath}.`)) &&
        (Boolean(field?.errorMessage) || (submitted && field?.valid === false)),
    )
    .map(([path]) => path)

  const errorSignature = errors.join('|')

  useEffect(() => {
    if (!errorSignature) {
      handledErrors.current = ''
      return
    }

    if (handledErrors.current === errorSignature) return

    // Switch to Itinerary tab if not already active
    const tab = Array.from(
      document.querySelectorAll<HTMLButtonElement>('.tabs-field__tab-button'),
    ).find((button) =>
      /^(?:Lịch trình|Itinerary)(?:\s|\d|$)/u.test(button.textContent?.trim() || ''),
    )
    if (tab && !tab.classList.contains('tabs-field__tab-button--active')) {
      tab.click()
    }

    // Identify invalid rows and uncollapse them if needed
    const invalidRowIndices = new Set<number>()
    for (const errPath of errors) {
      const match = errPath.match(/^itineraryDays\.(\d+)\./)
      if (match) {
        invalidRowIndices.add(Number(match[1]))
      }
    }

    if (rows.length > 0 && invalidRowIndices.size > 0) {
      const hasCollapsedInvalidRow = rows.some(
        (row, index) => invalidRowIndices.has(index) && row.collapsed,
      )
      if (hasCollapsedInvalidRow) {
        const updatedRows = rows.map((row, index) =>
          invalidRowIndices.has(index) ? { ...row, collapsed: false } : row,
        )
        dispatchFields({
          type: 'SET_ROW_COLLAPSED',
          path: itineraryPath,
          updatedRows,
        })
        return
      }
    }

    // Prefer nested field error over aggregate array error
    const nestedErrors = errors.filter((p) => p !== itineraryPath)
    const targetError = nestedErrors[0] || errors[0]
    const isNestedError = targetError !== itineraryPath

    let rafId: number | null = null
    const startTime = Date.now()

    const attemptFocus = () => {
      const target = isNestedError
        ? (document.getElementById(`field-${targetError.replace(/\./gu, '__')}`) as HTMLElement | null)
        : (document.getElementById(`field-${targetError.replace(/\./gu, '__')}`) as HTMLElement | null) ||
          document.querySelector<HTMLElement>('.tour-itinerary-days')

      if (target && isElementVisible(target)) {
        if (!target.matches('input, textarea, select, button, [tabindex]')) {
          target.tabIndex = -1
        }
        target.scrollIntoView({ behavior: 'smooth', block: 'center' })
        target.focus({ preventScroll: true })
        handledErrors.current = errorSignature
        return
      }

      // Retry if target is not yet mounted or not yet visible (e.g. asynchronous tab switch)
      if (Date.now() - startTime < 2000) {
        rafId = window.requestAnimationFrame(attemptFocus)
      }
    }

    rafId = window.requestAnimationFrame(attemptFocus)

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
    }
  }, [dispatchFields, errorSignature, errors, rows])

  return null
}
