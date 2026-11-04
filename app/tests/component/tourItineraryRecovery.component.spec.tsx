import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Row = { id: string; collapsed?: boolean; isLoading?: boolean }
type Field = { errorMessage?: string; valid?: boolean; value?: unknown; rows?: Row[] }
type Fields = Record<string, Field>
type CollapseAction = { type: string; path: string; updatedRows?: Row[] }

const originalGetClientRects = HTMLElement.prototype.getClientRects

const observations = vi.hoisted(() => ({ dispatch: vi.fn(), isEditing: false, scroll: vi.fn() }))
const FormContext = React.createContext<{ fields: Fields; dispatch: (action: CollapseAction) => void }>({
  fields: {},
  dispatch: () => undefined,
})

vi.mock('@payloadcms/ui', () => ({
  useAllFormFields: () => {
    const context = React.useContext(FormContext)
    return [context.fields, context.dispatch]
  },
  useDocumentInfo: () => ({ isEditing: observations.isEditing }),
  useFormSubmitted: () => true,
}))

import TourItineraryValidationNavigator from '@/components/TourItineraryValidationNavigator'

function FormHarness({ initialFields }: { initialFields: Fields }) {
  const [fields, setFields] = React.useState(initialFields)
  const [tabActive, setTabActive] = React.useState(false)
  const rows = fields.itineraryDays?.rows || []
  const dispatch = React.useCallback((action: CollapseAction) => {
    observations.dispatch(action)
    if (action.updatedRows) {
      setFields((current) => ({ ...current, [action.path]: { ...current[action.path], rows: action.updatedRows } }))
    }
  }, [])

  return (
    <FormContext.Provider value={{ fields, dispatch }}>
      <button
        className={`tabs-field__tab-button${tabActive ? ' tabs-field__tab-button--active' : ''}`}
        onClick={() => setTabActive(true)}
        type="button"
      >Lịch trình<span>3</span></button>
      <button type="button" onClick={() => setFields((current) => ({
        ...current,
        itineraryDays: { rows: [{ id: 'new-day', collapsed: true }], value: 1 },
      }))}>Add day</button>
      <button type="button" onClick={() => setFields((current) => ({ ...current, unrelated: { value: 'changed' } }))}>Unrelated change</button>
      <button type="button" onClick={() => setFields((current) => ({
        ...current,
        itineraryDays: { rows: [{ id: 'loading-day', isLoading: true }], value: 1 },
      }))}>Add loading day</button>
      <button type="button" onClick={() => setFields((current) => ({
        ...current,
        itineraryDays: { rows: [{ id: 'loading-day', isLoading: false, collapsed: true }], value: 1 },
      }))}>Finish loading</button>
      <div className="tour-itinerary-days" id="field-itineraryDays">
        {rows.map((row, index) => (
          <div
            className={`array-field__row collapsible${row.collapsed ? ' collapsible--collapsed' : ''}`}
            data-testid={`row-${index}`}
            key={row.id}
          >
            <button
              type="button"
              className="collapsible__toggle"
              onClick={() => setFields((current) => ({
                ...current,
                itineraryDays: {
                  ...current.itineraryDays,
                  rows: rows.map((item) => item.id === row.id ? { ...item, collapsed: !item.collapsed } : item),
                },
              }))}
            >Toggle {index}</button>
            <div style={{ display: row.collapsed ? 'none' : 'block' }}>
              <input id={`field-itineraryDays__${index}__dayNumber`} aria-label={`Day ${index}`} />
              <input id={`field-itineraryDays__${index}__title`} aria-label={`Title ${index}`} />
            </div>
          </div>
        ))}
      </div>
      <TourItineraryValidationNavigator />
    </FormContext.Provider>
  )
}

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'getClientRects', { configurable: true, value: function (this: HTMLElement) {
    if (this.hidden || this.style.display === 'none') return []
    let ancestor: HTMLElement | null = this.parentElement
    while (ancestor) {
      if (ancestor.hidden || ancestor.style.display === 'none') return []
      ancestor = ancestor.parentElement
    }
    return [new DOMRect(0, 0, 100, 20)]
  } })
  observations.isEditing = false
  observations.dispatch.mockReset()
  observations.scroll.mockReset()
  Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: observations.scroll })
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => window.setTimeout(() => callback(0), 16))
  vi.stubGlobal('cancelAnimationFrame', (id: number) => window.clearTimeout(id))
})

afterEach(() => {
  cleanup()
  Object.defineProperty(HTMLElement.prototype, 'getClientRects', { configurable: true, value: originalGetClientRects })
  vi.unstubAllGlobals()
})

describe('Collapsed itinerary row recovery', () => {
  it('opens the first added row on a new document without repeatedly undoing a manual collapse', async () => {
    render(<FormHarness initialFields={{ itineraryDays: { rows: [], value: 0 } }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add day' }))
    await waitFor(() => expect(screen.getByTestId('row-0').classList.contains('collapsible--collapsed')).toBe(false))
    fireEvent.click(screen.getByRole('button', { name: 'Toggle 0' }))
    fireEvent.click(screen.getByRole('button', { name: 'Unrelated change' }))
    await new Promise((resolve) => setTimeout(resolve, 15))
    expect(screen.getByTestId('row-0').classList.contains('collapsible--collapsed')).toBe(true)
  })

  it('keeps an existing document row collapsed without validation errors', async () => {
    observations.isEditing = true
    render(<FormHarness initialFields={{ itineraryDays: { rows: [{ id: 'old-day', collapsed: true }], value: 1 } }} />)
    await new Promise((resolve) => setTimeout(resolve, 15))
    expect(screen.getByTestId('row-0').classList.contains('collapsible--collapsed')).toBe(true)
    expect(observations.dispatch).not.toHaveBeenCalled()
  })

  it('opens only the invalid row before focusing its field, even when the tab has an error badge', async () => {
    observations.isEditing = true
    render(<FormHarness initialFields={{
      itineraryDays: { rows: [{ id: 'day-0', collapsed: true }, { id: 'day-1', collapsed: true }], value: 2 },
      'itineraryDays.1.title': { errorMessage: 'Required', valid: false },
    }} />)
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Title 1')))
    expect(screen.getByTestId('row-1').classList.contains('collapsible--collapsed')).toBe(false)
    expect(screen.getByTestId('row-0').classList.contains('collapsible--collapsed')).toBe(true)
    expect(screen.getByRole('button', { name: 'Lịch trình3' }).className).toContain('tabs-field__tab-button--active')
  })

  it('prefers an invalid nested field over the aggregate array error', async () => {
    observations.isEditing = true
    render(<FormHarness initialFields={{
      itineraryDays: { rows: [{ id: 'day-0', collapsed: true }], value: 1, valid: false },
      'itineraryDays.0.title': { errorMessage: 'Required', valid: false },
    }} />)
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Title 0')))
    expect(screen.getByTestId('row-0').classList.contains('collapsible--collapsed')).toBe(false)
  })

  it('does not steal focus or redispatch the same error during unrelated edits', async () => {
    observations.isEditing = true
    render(<FormHarness initialFields={{
      itineraryDays: { rows: [{ id: 'day-0', collapsed: true }], value: 1 },
      'itineraryDays.0.title': { errorMessage: 'Required', valid: false },
    }} />)
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Title 0')))
    const calls = observations.dispatch.mock.calls.length
    const other = screen.getByRole('button', { name: 'Unrelated change' })
    other.focus()
    fireEvent.click(other)
    await new Promise((resolve) => setTimeout(resolve, 15))
    expect(document.activeElement).toBe(other)
    expect(observations.dispatch).toHaveBeenCalledTimes(calls)
  })

  it('respects manual collapse when a new document row was already expanded initially', async () => {
    render(<FormHarness initialFields={{ itineraryDays: { rows: [{ id: 'new-day', collapsed: false }], value: 1 } }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Toggle 0' }))
    await new Promise((resolve) => setTimeout(resolve, 40))
    expect(screen.getByTestId('row-0').classList.contains('collapsible--collapsed')).toBe(true)
  })

  it('waits for the invalid input to mount after opening an asynchronous tab', async () => {
    observations.isEditing = true
    const fields: Fields = {
      itineraryDays: { rows: [{ id: 'day-0', collapsed: false }], value: 1 },
      'itineraryDays.0.title': { errorMessage: 'Required', valid: false },
    }
    function DeferredTab() {
      const [mounted, setMounted] = React.useState(false)
      const dispatch = React.useCallback(() => undefined, [])
      return (
        <FormContext.Provider value={{ fields, dispatch }}>
          <button
            className={`tabs-field__tab-button${mounted ? ' tabs-field__tab-button--active' : ''}`}
            type="button"
            onClick={() => window.setTimeout(() => setMounted(true), 25)}
          >Itinerary</button>
          {mounted ? <div className="tour-itinerary-days"><input id="field-itineraryDays__0__title" aria-label="Deferred title" /></div> : null}
          <TourItineraryValidationNavigator />
        </FormContext.Provider>
      )
    }
    render(<DeferredTab />)
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Deferred title')))
  })


  it('waits for Payload ADD_ROW loading metadata before expanding the initialized first row', async () => {
    render(<FormHarness initialFields={{ itineraryDays: { rows: [], value: 0 } }} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add loading day' }))
    expect(observations.dispatch).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Finish loading' }))
    await waitFor(() => expect(screen.getByTestId('row-0').classList.contains('collapsible--collapsed')).toBe(false))
  })


  it('waits for an existing hidden input to become visible before recording successful focus', async () => {
    observations.isEditing = true
    const focusVisibility: boolean[] = []
    const fields: Fields = {
      itineraryDays: { rows: [{ id: 'day-0', collapsed: false }], value: 1 },
      'itineraryDays.0.title': { errorMessage: 'Required', valid: false },
    }
    function HiddenTab() {
      const [active, setActive] = React.useState(false)
      const dispatch = React.useCallback(() => undefined, [])
      return (
        <FormContext.Provider value={{ fields, dispatch }}>
          <button className={`tabs-field__tab-button${active ? ' tabs-field__tab-button--active' : ''}`} type="button" onClick={() => window.setTimeout(() => setActive(true), 25)}>Itinerary</button>
          <div className="tour-itinerary-days" hidden={!active}>
            <input
              id="field-itineraryDays__0__title"
              aria-label="Initially hidden title"
              onFocus={(event) => focusVisibility.push(event.currentTarget.getClientRects().length > 0)}
            />
          </div>
          <TourItineraryValidationNavigator />
        </FormContext.Provider>
      )
    }
    render(<HiddenTab />)
    await waitFor(() => expect(focusVisibility).toEqual([true]))
    expect(document.activeElement).toBe(screen.getByLabelText('Initially hidden title'))
  })

})
