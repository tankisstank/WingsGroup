import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { Page, Post } from '@/payload-types'

vi.mock('next/navigation', () => ({ usePathname: () => '/internal-rewrite' }))
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>{children}</a>
  ),
}))
// Block rendering is outside these link-node fixtures; the Lexical converter remains real.
vi.mock('@/blocks/MediaBlock/Component', () => ({ MediaBlock: () => null }))
vi.mock('@/blocks/Code/Component', () => ({ CodeBlock: () => null }))
vi.mock('@/blocks/Banner/Component', () => ({ BannerBlock: () => null }))
vi.mock('@/blocks/CallToAction/Component', () => ({ CallToActionBlock: () => null }))

import { CMSLink } from '@/components/Link'
import { RelatedPages } from '@/components/RelatedPages'
import RichText from '@/components/RichText'
import { Providers } from '@/providers'
import { SitePathProvider, useSiteCode } from '@/providers/SitePath'

const records = [
  { id: 101, pathname: '/tour', slug: 'tour', title: 'Catalog', expected: '/' },
  { id: 102, pathname: '/', slug: 'home', title: 'Original home', expected: '/ve-wingsgo' },
  { id: 103, pathname: '/gioi-thieu', slug: 'gioi-thieu', title: 'Introduction', expected: '/gioi-thieu' },
  { id: 104, pathname: '/tour/japan', slug: 'japan', title: 'Japan', expected: '/tour/japan' },
].map((record) => ({
  ...record,
  site: 1,
  hero: { type: 'none' as const },
  layout: [],
  updatedAt: '2026-11-14T00:00:00.000Z',
  createdAt: '2026-11-14T00:00:00.000Z',
}))

function anchors(children: React.ReactNode, locale: 'vi' | 'en', siteCode = 'wings-go') {
  const alias = siteCode === 'wings-group' ? 'wingsgroup' : 'wingsgo'
  const markup = renderToStaticMarkup(
    <SitePathProvider publicLocale={locale} publicPathname={`/${alias}/${locale}/current`} siteCode={siteCode}>
      {children}
    </SitePathProvider>,
  )
  const container = document.createElement('div')
  container.innerHTML = markup
  return Array.from(container.querySelectorAll('a'))
}

function editorState(fields: Record<string, unknown>) {
  return {
    root: {
      type: 'root',
      version: 1,
      direction: 'ltr',
      format: '',
      indent: 0,
      children: [{
        type: 'paragraph',
        version: 1,
        direction: 'ltr',
        format: '',
        indent: 0,
        children: [{
          type: 'link',
          version: 3,
          direction: 'ltr',
          format: '',
          indent: 0,
          fields,
          children: [{
            type: 'text',
            version: 1,
            text: 'Document label',
            format: 1,
            detail: 0,
            mode: 'normal',
            style: '',
          }],
        }],
      }],
    },
  } as React.ComponentProps<typeof RichText>['data']
}

describe.each(['vi', 'en'] as const)('US-096 document links in %s', (locale) => {
  it.each(records)('CMSLink projects page $pathname before locale/site prefix', (record) => {
    const [link] = anchors(
      <CMSLink type="reference" reference={{ relationTo: 'pages', value: record as Page }} label={record.title} />,
      locale,
    )
    expect(link.getAttribute('href')).toBe(`/wingsgo/${locale}${record.expected === '/' ? '' : record.expected}`)
    expect(link.textContent).toBe(record.title)
  })

  it('does not project literal catalog-home or post references', () => {
    const links = anchors(<>
      <CMSLink type="custom" url="/" label="Catalog home" />
      <CMSLink type="reference" reference={{ relationTo: 'posts', value: { id: 301, slug: 'tour' } as Post }} label="Post" />
    </>, locale)
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      `/wingsgo/${locale}`,
      `/wingsgo/${locale}/posts/tour`,
    ])
  })

  it('uses the current tenant rather than the referenced document site', () => {
    const [link] = anchors(
      <CMSLink type="reference" reference={{ relationTo: 'pages', value: records[1] }} label="Group home" />,
      locale,
      'wings-group',
    )
    expect(link.getAttribute('href')).toBe(`/wingsgroup/${locale}`)
  })

  it('server-renders real RelatedPages with both projected records and unchanged routes', () => {
    const links = anchors(<RelatedPages pages={records} locale={locale} siteCode="wings-go" />, locale)
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      `/wingsgo/${locale}`,
      `/wingsgo/${locale}/ve-wingsgo`,
      `/wingsgo/${locale}/gioi-thieu`,
      `/wingsgo/${locale}/tour/japan`,
    ])
    expect(links.map((link) => link.textContent)).toEqual(records.map((record) => record.title))
  })

  it('keeps Group RelatedPages identity and optional siteCode default unchanged', () => {
    for (const siteCode of ['wings-group', undefined]) {
      const links = anchors(<RelatedPages pages={records.slice(0, 2)} siteCode={siteCode} />, locale, 'wings-group')
      expect(links.map((link) => link.getAttribute('href'))).toEqual([
        `/wingsgroup/${locale}/tour`,
        `/wingsgroup/${locale}`,
      ])
    }
  })

  it.each(records)('RichText page $pathname uses actual CMSLink without losing children/newTab', (record) => {
    const data = editorState({
      linkType: 'internal',
      doc: { relationTo: 'pages', value: record },
      newTab: true,
    })
    const [link] = anchors(<RichText data={data} />, locale)
    expect(link.getAttribute('href')).toBe(`/wingsgo/${locale}${record.expected === '/' ? '' : record.expected}`)
    expect(link.textContent).toBe('Document label')
    expect(link.querySelector('strong, b')?.textContent).toBe('Document label')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('keeps RichText Group page, post and literal link behavior unchanged', () => {
    const [groupLink] = anchors(<RichText data={editorState({
      linkType: 'internal',
      doc: { relationTo: 'pages', value: records[1] },
    })} />, locale, 'wings-group')
    expect(groupLink.getAttribute('href')).toBe(`/wingsgroup/${locale}`)
    for (const [fields, expected] of [
      [{ linkType: 'internal', doc: { relationTo: 'posts', value: { id: 301, slug: 'tour' } } }, '/posts/tour'],
      [{ linkType: 'custom', url: '/' }, '/'],
      [{ linkType: 'custom', url: 'javascript:alert(1)' }, '#'],
      [{ linkType: 'custom', url: '//outside.example' }, '#'],
    ] as const) {
      const [link] = anchors(<RichText data={editorState(fields)} />, locale)
      expect(link.getAttribute('href')).toBe(expected)
      expect(link.textContent).toBe('Document label')
    }
  })
})

describe('US-096 tenant context contract', () => {
  function SiteCodeProbe() {
    return <span>{useSiteCode() || 'empty'}</span>
  }

  it('defaults to an empty tenant outside and inside an unspecified provider', () => {
    expect(renderToStaticMarkup(<SiteCodeProbe />)).toBe('<span>empty</span>')
    expect(renderToStaticMarkup(
      <SitePathProvider publicLocale="vi" publicPathname="/wingsgo/vi">
        <SiteCodeProbe />
      </SitePathProvider>,
    )).toBe('<span>empty</span>')
    const [link] = anchors(
      <CMSLink type="reference" reference={{ relationTo: 'pages', value: records[1] as Page }} label="Unspecified tenant" />,
      'vi',
      '',
    )
    expect(link.getAttribute('href')).toBe('/wingsgo/vi')
  })

  it('forwards tenant code through the real Providers wrapper', () => {
    const markup = renderToStaticMarkup(
      <Providers publicLocale="en" publicPathname="/wingsgo/en" siteCode="wings-go">
        <SiteCodeProbe />
        <CMSLink type="reference" reference={{ relationTo: 'pages', value: records[1] as Page }} label="About WingsGo" />
      </Providers>,
    )
    const container = document.createElement('div')
    container.innerHTML = markup
    expect(container.querySelector('span')?.textContent).toBe('wings-go')
    expect(container.querySelector('a')?.getAttribute('href')).toBe('/wingsgo/en/ve-wingsgo')
  })
})
