// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

const getUser = vi.fn()
vi.mock('@/lib/auth/require-user', () => ({ getUser: () => getUser() }))
const ensureMirrored = vi.fn()
vi.mock('@/lib/images/mirror', () => ({ ensureMirrored: (...a: unknown[]) => ensureMirrored(...a) }))

import { GET } from './[pageId]/[fileKey]/route'

const ctx = { params: Promise.resolve({ pageId: 'p1', fileKey: 'k1' }) }
const req = () => new Request('http://localhost/api/img/p1/k1')

beforeEach(() => { getUser.mockReset(); ensureMirrored.mockReset() })

describe('GET /api/img', () => {
  it('401 when signed out', async () => {
    getUser.mockResolvedValue(null)
    expect((await GET(req(), ctx)).status).toBe(401)
    expect(ensureMirrored).not.toHaveBeenCalled()
  })
  it('streams privately cached', async () => {
    getUser.mockResolvedValue({ email: 'o@x' })
    ensureMirrored.mockResolvedValue({ body: new Response('x').body, contentType: 'image/jpeg' })
    const res = await GET(req(), ctx)
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, max-age=86400')
    expect(res.headers.get('content-type')).toBe('image/jpeg')
  })
  it('404 when the image is gone', async () => {
    getUser.mockResolvedValue({ email: 'o@x' })
    ensureMirrored.mockResolvedValue(null)
    expect((await GET(req(), ctx)).status).toBe(404)
  })
})
