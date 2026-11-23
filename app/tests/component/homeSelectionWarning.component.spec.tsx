import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import HomeSelectionWarning from '@/components/AdminGuidance/HomeSelectionWarning'

const { fields } = vi.hoisted(() => ({
  fields: {} as Record<string, { rows?: unknown[]; value?: unknown }>,
}))
vi.mock('@payloadcms/ui', () => ({
  useFormFields: (select: (state: [typeof fields]) => string) => select([fields]),
}))
afterEach(cleanup)

it('names missing selections and clears the warning when the editor fills them', () => {
  const home = 'wingsSideHiFi.home'
  const props = { path: home + '.selectionWarning', destinations: ['hanoi'], styles: ['culture'] }
  const view = render(<HomeSelectionWarning {...props} />)
  expect(screen.getByRole('status').textContent).toContain('vị trí 1, 2, 3')
  for (const [name, key] of [['destinationTourSelections', 'hanoi'], ['styleTourSelections', 'culture']]) {
    const group = home + '.' + name
    fields[group] = { rows: [{}] }
    fields[group + '.0.key'] = { value: key }
    fields[group + '.0.tour'] = { value: 69 }
  }
  fields[home + '.featuredJourneySelections.0.tour'] = { value: 69 }
  fields[home + '.featuredJourneySelections.2.tour'] = { value: 62 }
  view.rerender(<HomeSelectionWarning {...props} />)
  expect(screen.getByRole('status').textContent).toContain('vị trí 2.')
  expect(screen.getByRole('status').textContent).not.toContain('Điểm đến')
  fields[home + '.featuredJourneySelections.1.tour'] = { value: 63 }
  view.rerender(<HomeSelectionWarning {...props} />)
  expect(screen.queryByRole('status')).toBeNull()
})
