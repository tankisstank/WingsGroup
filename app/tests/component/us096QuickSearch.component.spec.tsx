import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const push = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}))

import { WingsGoQuickSearchForm } from '@/heros/WingsGoQuickSearchForm'

describe('US-096 WingsGo quick search navigation', () => {
  afterEach(() => {
    cleanup()
    push.mockReset()
  })

  it.each([
    ['/wingsgo?source=header&offset=20', 'en', '/wingsgo/en?source=header&market=domestic'],
    ['/en/tour?source=header&offset=20', 'en', '/en?source=header&market=domestic'],
    ['/wingsgo/en/tour?source=header&offset=20', 'en', '/wingsgo/en?source=header&market=domestic'],
  ])('submits search filters to the catalog home from %s', (path, locale, expected) => {
    window.history.replaceState({}, '', path)
    render(<WingsGoQuickSearchForm locale={locale} monthOptions={[]} />)

    fireEvent.change(screen.getByRole('combobox', { name: /destination/i }), {
      target: { value: 'korea' },
    })
    fireEvent.click(screen.getByRole('button'))

    expect(push).toHaveBeenCalledWith(expected.replace('domestic', 'korea'), { scroll: false })
  })
})
