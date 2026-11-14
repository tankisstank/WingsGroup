import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { proxy } from '@/proxy'

describe('US-096 WingsGo catalog redirect', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each([
    ['https://wingsgo.vn/tour?market=domestic&season=summer', 'wingsgo.vn', 'https://wingsgo.vn/?market=domestic&season=summer'],
    ['https://wingsgo.vn/en/tour?source=header', 'wingsgo.vn', 'https://wingsgo.vn/en?source=header'],
    ['https://wingsgo.vn/vi/tour?source=header', 'wingsgo.vn', 'https://wingsgo.vn/?source=header'],
    ['http://localhost/wingsgo/tour?market=asia', 'localhost', 'http://localhost/wingsgo?market=asia'],
    ['http://localhost/wingsgo/en/tour?market=asia', 'localhost', 'http://localhost/wingsgo/en?market=asia'],
  ])('redirects %s to the catalog home in one hop', async (url, host, destination) => {
    const response = await proxy(new NextRequest(url, { headers: { host } }))

    expect(response.status).toBe(308)
    expect(response.headers.get('location')).toBe(destination)
  })

  it.each(['/tour/old', '/tour/', '/tour308'])('leaves non-exact catalog paths alone: %s', async (path) => {
    const response = await proxy(new NextRequest(`https://wingsgo.vn${path}`, {
      headers: { host: 'wingsgo.vn' },
    }))

    expect(response.status).not.toBe(308)
  })

  it('does not trust a forwarded WingsGo host for another tenant', async () => {
    const response = await proxy(new NextRequest('https://wingsplus.vn/tour?market=asia', {
      headers: {
        host: 'wingsplus.vn',
        'x-forwarded-host': 'wingsgo.vn',
      },
    }))

    expect(response.status).not.toBe(308)
  })

  it('keeps HEAD redirect parity and all query parameters', async () => {
    const response = await proxy(new NextRequest('https://wingsgo.vn/tour?market=asia&tag=a&tag=b', {
      method: 'HEAD',
      headers: { host: 'wingsgo.vn' },
    }))

    expect(response.status).toBe(308)
    expect(response.headers.get('location')).toBe('https://wingsgo.vn/?market=asia&tag=a&tag=b')
    expect(await response.text()).toBe('')
  })

  it('does not redirect mutation methods', async () => {
    const response = await proxy(new NextRequest('https://wingsgo.vn/tour?market=asia', {
      method: 'POST',
      headers: { host: 'wingsgo.vn' },
    }))

    expect(response.status).not.toBe(308)
  })
})
