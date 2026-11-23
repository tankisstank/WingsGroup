import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

describe('Next Image public-media policy', () => {
  it('limits local and remote optimization to shared brand assets', () => {
    const source = readFileSync(join(process.cwd(), 'next.config.ts'), 'utf8')

    expect(source.match(/pathname: '\/brand\/\*\*'/g)).toHaveLength(2)
    expect(source).not.toContain("pathname: '/media/**'")
    expect(source).not.toContain("pathname: '/api/media/file/**'")
  })
})
