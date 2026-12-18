// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

const getUser = vi.fn()
vi.mock('@/lib/auth/require-user', () => ({ getUser: () => getUser() }))
const uploadImage = vi.fn(async () => ({ uploadId: 'u1' }))
vi.mock('@/lib/repo', () => ({ getRepo: () => ({ uploadImage }) }))

import { POST } from './route'

function upload(size: number, type: string) {
  const fd = new FormData()
  fd.set('file', new File([new Uint8Array(size)], 'a.jpg', { type }))
  return new Request('http://localhost/api/uploads', { method: 'POST', body: fd })
}

beforeEach(() => { getUser.mockReset(); getUser.mockResolvedValue({ email: 'o@x' }); uploadImage.mockClear() })

describe('POST /api/uploads', () => {
  it('401 when signed out', async () => {
    getUser.mockResolvedValue(null)
    expect((await POST(upload(10, 'image/jpeg'))).status).toBe(401)
  })
  it('413 over 4 MB', async () => {
    expect((await POST(upload(5_000_000, 'image/jpeg'))).status).toBe(413)
  })
  it('415 for non-images', async () => {
    expect((await POST(upload(10, 'application/pdf'))).status).toBe(415)
  })
  it('400 with no file', async () => {
    expect((await POST(new Request('http://localhost/api/uploads', { method: 'POST', body: new FormData() }))).status).toBe(400)
  })
  it('returns the upload id', async () => {
    const res = await POST(upload(10, 'image/webp'))
    expect(await res.json()).toEqual({ uploadId: 'u1' })
    expect(uploadImage).toHaveBeenCalledWith(expect.any(Blob), 'a.jpg')
  })
  it('502 when Notion refuses', async () => {
    uploadImage.mockRejectedValueOnce(new Error('nope'))
    expect((await POST(upload(10, 'image/png'))).status).toBe(502)
  })
})
