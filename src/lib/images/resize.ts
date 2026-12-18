// Browser-side: shrink an image before upload so it stays under the 4 MB limit.

export function fitWithin(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

type Encode = (type: string, quality: number) => Promise<Blob>

const QUALITIES = [0.9, 0.82, 0.74, 0.66, 0.58, 0.5, 0.42]

/** Try WebP (or JPEG if the browser can't make WebP) at falling quality until it fits. */
export async function encodeUntilFits(encode: Encode, maxBytes: number): Promise<Blob> {
  let type = 'image/webp'
  for (const q of QUALITIES) {
    const out = await encode(type, q)
    if (out.type !== type) {
      type = 'image/jpeg'
      const jpeg = await encode(type, q)
      if (jpeg.size <= maxBytes) return jpeg
      continue
    }
    if (out.size <= maxBytes) return out
  }
  throw new Error('That image is too large even after shrinking it.')
}

export async function downsizeImage(file: File, maxEdge = 2400, maxBytes = 4_000_000): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const { width, height } = fitWithin(bitmap.width, bitmap.height, maxEdge)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error("This browser can't resize images.")
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  return encodeUntilFits(
    (type, q) => new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't prepare the image."))), type, q)),
    maxBytes,
  )
}
