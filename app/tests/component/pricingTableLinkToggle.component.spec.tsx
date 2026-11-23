import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/components/Link', () => ({
  CMSLink: ({ children, url, label }: { children?: React.ReactNode; url: string; label: string }) => (
    <a href={url}>{children || label}</a>
  ),
}))

import { PricingTableBlock } from '@/blocks/PricingTable/Component'

afterEach(cleanup)

describe('PricingTable CMS link toggle', () => {
  it.each(['departure-table', 'tier-cards', 'comparison-table', 'single-offer', 'package-split', 'mobile-stacked'] as const)(
    'honors disabled links in %s without losing the tour information', (presentation) => {
      const item = { title: 'Seoul - Nami - Everland 5N4D', price: 'Từ 18.900.000',
        enableLink: false, link: { type: 'custom' as const, label: 'Xem chi tiết', url: '/tour/seoul-nami-everland-5n4d' } }
      const { container, rerender } = render(<PricingTableBlock blockType="pricingTable" title="Lịch tham khảo" presentation={presentation} items={[item]} />)
      expect(screen.getByText(item.title)).toBeTruthy()
      expect(screen.getByText(item.price)).toBeTruthy()
      expect(container.querySelectorAll('a')).toHaveLength(0)
      rerender(<PricingTableBlock blockType="pricingTable" title="Lịch tham khảo" presentation={presentation} items={[{ ...item, enableLink: true }]} />)
      expect(container.querySelectorAll('a')).toHaveLength(2)
      expect(container.querySelector('a')?.getAttribute('href')).toBe(item.link.url)
    },
  )
})
