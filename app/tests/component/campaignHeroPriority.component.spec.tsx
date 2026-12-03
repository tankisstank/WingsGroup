import { cleanup, render } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { TourCampaignPage } from '@/tours/StructuredPages'
import type { Media as MediaType } from '@/payload-types'

type NextImageMockProps = React.ImgHTMLAttributes<HTMLImageElement> & {
  blurDataURL?: string
  fill?: boolean
  placeholder?: string
  priority?: boolean
  quality?: number
  unoptimized?: boolean
}

vi.mock('next/image', () => ({
  default: (props: NextImageMockProps) => {
    const {
      blurDataURL: _blurDataURL,
      fill: _fill,
      fetchPriority,
      placeholder: _placeholder,
      priority,
      quality: _quality,
      unoptimized,
      ...imageProps
    } = props

    return (
      // eslint-disable-next-line @next/next/no-img-element -- expose Next Image props in the rendered test output
      <img
        {...imageProps}
        alt={imageProps.alt || ''}
        data-fetchpriority={fetchPriority}
        data-priority={priority ? 'true' : 'false'}
        data-unoptimized={unoptimized ? 'true' : 'false'}
      />
    )
  },
}))

afterEach(cleanup)

describe('campaign hero image priority', () => {
  it('loads only the campaign hero eagerly with high priority and grid-sized sources', () => {
    const heroMedia = {
      id: 1,
      alt: 'Jeju coast',
      filename: 'jeju-coast.jpg',
      url: '/media/jeju-coast.jpg',
      width: 1920,
      height: 1080,
      sizes: {},
    } as unknown as MediaType

    const { container } = render(
      <TourCampaignPage
        campaign={{
          heroMedia,
          summary: 'A seasonal island escape.',
          title: 'Jeju Spring',
        }}
        departures={[]}
        locale="en"
      />,
    )

    const images = container.querySelectorAll('img')
    const hero = images[0]

    expect(images).toHaveLength(1)
    expect(hero?.getAttribute('loading')).toBe('eager')
    expect(hero?.getAttribute('data-fetchpriority')).toBe('high')
    expect(hero?.getAttribute('data-priority')).toBe('true')
    expect(hero?.getAttribute('sizes')).toBe(
      '(max-width: 1023px) 100vw, (max-width: 1375px) 45vw, 38rem',
    )
    expect(container.querySelector('h1')?.textContent).toBe('Jeju Spring')
    expect(container.textContent).toContain('A seasonal island escape.')
  })
})
