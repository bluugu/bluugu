import { createHash } from 'node:crypto'

/** Stable id for a Notion file: sha1 of its URL without the (re-signed) query string. */
export function fileKey(url: string): string {
  const bare = url.split('?')[0]
  return createHash('sha1').update(bare).digest('hex').slice(0, 16)
}

export function imageSrc(pageId: string, key: string): string {
  return `/api/img/${pageId}/${key}`
}
