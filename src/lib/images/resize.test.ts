import { describe, it, expect } from 'vitest'
import { fitWithin, encodeUntilFits } from './resize'

describe('fitWithin', () => {
  it('scales the long edge down to the max', () => {
    expect(fitWithin(4000, 3000, 2400)).toEqual({ width: 2400, height: 1800 })
    expect(fitWithin(3000, 6000, 2400)).toEqual({ width: 1200, height: 2400 })
  })
  it('never scales up', () => {
    expect(fitWithin(800, 600, 2400)).toEqual({ width: 800, height: 600 })
  })
})

describe('encodeUntilFits', () => {
  const blob = (size: number, type: string) => new Blob([new Uint8Array(size)], { type })
  it('steps quality down until it fits', async () => {
    const tried: number[] = []
    const out = await encodeUntilFits(async (type, q) => { tried.push(q); return blob(q > 0.6 ? 5_000_000 : 1_000, type) }, 4_000_000)
    expect(out.size).toBeLessThanOrEqual(4_000_000)
    expect(out.type).toBe('image/webp')
    expect(tried[0]).toBeGreaterThan(tried[tried.length - 1])
  })
  it('falls back to JPEG when WebP is unsupported', async () => {
    const out = await encodeUntilFits(async (type) => blob(100, type === 'image/webp' ? 'image/png' : type), 4_000_000)
    expect(out.type).toBe('image/jpeg')
  })
  it('throws when nothing fits', async () => {
    await expect(encodeUntilFits(async (type) => blob(9_000_000, type), 4_000_000)).rejects.toThrow(/too large/i)
  })
})
