import { describe, it, expect } from 'vitest'
import { fileKey, imageSrc } from './keys'

describe('image keys', () => {
  it('is stable across re-signed URLs', () => {
    expect(fileKey('https://prod-files.s3/abc/photo.jpg?X-Amz=1')).toBe(fileKey('https://prod-files.s3/abc/photo.jpg?X-Amz=2'))
    expect(fileKey('https://prod-files.s3/abc/photo.jpg')).not.toBe(fileKey('https://prod-files.s3/abc/other.jpg'))
    expect(fileKey('https://x/a.jpg')).toMatch(/^[0-9a-f]{16}$/)
  })
  it('builds the private route', () => {
    expect(imageSrc('p1', 'k1')).toBe('/api/img/p1/k1')
  })
})
