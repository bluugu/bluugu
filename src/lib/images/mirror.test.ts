// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

const get = vi.fn()
const put = vi.fn()
vi.mock('@vercel/blob', () => ({ get: (...a: unknown[]) => get(...a), put: (...a: unknown[]) => put(...a) }))
const freshFiles = vi.fn()
vi.mock('@/lib/repo', () => ({ getRepo: () => ({ freshFiles }) }))

import { ensureMirrored } from './mirror'

const stream = () => new Response('img').body!

beforeEach(() => {
  get.mockReset(); put.mockReset(); freshFiles.mockReset()
  vi.stubEnv('PLANNER_DATA', 'notion')
  vi.stubGlobal('fetch', vi.fn(async () => new Response('bytes', { headers: { 'content-type': 'image/jpeg' } })))
})

describe('ensureMirrored', () => {
  it('serves from the private store when mirrored', async () => {
    get.mockResolvedValue({ statusCode: 200, stream: stream(), blob: { contentType: 'image/webp' } })
    const r = await ensureMirrored('p1', 'k1')
    expect(r?.contentType).toBe('image/webp')
    expect(get).toHaveBeenCalledWith('mirror/p1/k1', expect.objectContaining({ access: 'private' }))
    expect(freshFiles).not.toHaveBeenCalled()
  })
  it('mirrors privately on a miss', async () => {
    get.mockResolvedValue(null)
    freshFiles.mockResolvedValue([{ key: 'k1', url: 'https://x/a.jpg', name: 'a.jpg' }])
    const r = await ensureMirrored('p1', 'k1')
    expect(put).toHaveBeenCalledWith('mirror/p1/k1', expect.anything(), expect.objectContaining({ access: 'private', contentType: 'image/jpeg' }))
    expect(r?.contentType).toBe('image/jpeg')
  })
  it('returns null when the image is gone from the page', async () => {
    get.mockResolvedValue(null)
    freshFiles.mockResolvedValue([])
    expect(await ensureMirrored('p1', 'k1')).toBeNull()
  })
  it('returns null when the download fails or is not an image', async () => {
    get.mockResolvedValue(null)
    freshFiles.mockResolvedValue([{ key: 'k1', url: 'https://x/a.jpg', name: 'a.jpg' }])
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 403 })))
    expect(await ensureMirrored('p1', 'k1')).toBeNull()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>', { headers: { 'content-type': 'text/html' } })))
    expect(await ensureMirrored('p1', 'k1')).toBeNull()
  })
  it('refuses SVG files, which can carry scripts', async () => {
    get.mockResolvedValue(null)
    freshFiles.mockResolvedValue([{ key: 'k1', url: 'https://x/a.svg', name: 'a.svg' }])
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<svg><script>alert(1)</script></svg>', { headers: { 'content-type': 'image/svg+xml' } })))
    expect(await ensureMirrored('p1', 'k1')).toBeNull()
    expect(put).not.toHaveBeenCalled()
  })
  it('still serves the image when the store is unavailable', async () => {
    get.mockRejectedValue(new Error('store down'))
    put.mockRejectedValue(new Error('store down'))
    freshFiles.mockResolvedValue([{ key: 'k1', url: 'https://x/a.jpg', name: 'a.jpg' }])
    expect((await ensureMirrored('p1', 'k1'))?.contentType).toBe('image/jpeg')
  })
  it('skips the store with sample data', async () => {
    vi.stubEnv('PLANNER_DATA', 'fake')
    freshFiles.mockResolvedValue([{ key: 'sample-1', url: '/fixtures/sample-1.jpg', name: 'sample-1.jpg' }])
    expect((await ensureMirrored('p1', 'sample-1'))?.contentType).toBe('image/jpeg')
    expect(get).not.toHaveBeenCalled()
    expect(put).not.toHaveBeenCalled()
  })
  it('rejects odd ids', async () => {
    expect(await ensureMirrored('../etc', 'k1')).toBeNull()
    expect(await ensureMirrored('p1', 'k/../1')).toBeNull()
    expect(get).not.toHaveBeenCalled()
  })
})
