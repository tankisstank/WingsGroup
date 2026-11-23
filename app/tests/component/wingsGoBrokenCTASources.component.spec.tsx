import React from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import fixture from '../fixtures/wingsGoBrokenCTA20261106.json'

vi.mock('@/components/Link', () => ({
  CMSLink: ({ children, url, label }: { children?: React.ReactNode; url: string; label?: string }) => (
    <a href={url}>{children || label}</a>
  ),
}))
vi.mock('@/components/Media', () => ({ Media: () => null }))

import { FeatureGridBlock } from '@/blocks/FeatureGrid/Component'
import { PricingTableBlock } from '@/blocks/PricingTable/Component'

afterEach(cleanup)

it.each(fixture)('removes only the broken CTA $brokenURL from actual production row data', (entry) => {
  const item = { ...entry.row, enableLink: true, link: {
    type: 'custom' as const, label: entry.row.link_label, url: entry.row.link_url,
  } }
  function block(enabled: boolean) {
    return entry.table === 'pages_blocks_feature_grid_items'
      ? <FeatureGridBlock blockType="featureGrid" title="Mùa du lịch" items={[{ ...item, enableLink: enabled }]} />
      : <PricingTableBlock blockType="pricingTable" title="Lịch tham khảo" items={[{
        ...item, price: 'price' in entry.row ? entry.row.price ?? '' : '', enableLink: enabled,
      }]} />
  }
  const { container, rerender } = render(block(true))
  expect(container.querySelector(`a[href="${entry.brokenURL}"]`)).toBeTruthy()
  rerender(block(false))
  expect(container.querySelectorAll('a')).toHaveLength(0)
  expect(container.textContent).toContain(entry.row.title)
  if ('price' in entry.row) expect(container.textContent).toContain(entry.row.price)
  expect(entry.row.enable_link).toBe(true)
})
