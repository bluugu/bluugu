import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { get, put } from '@vercel/blob'
import { getRepo } from '@/lib/repo'

const ID_RE = /^[A-Za-z0-9-]{1,64}$/
const MAX_BYTES = 25_000_000

export interface ImageBody { body: ReadableStream<Uint8Array> | Uint8Array; contentType: string }

/**
 * The image for {pageId}/{key}: from the private Blob mirror, or fetched fresh from Notion
 * and mirrored privately. Null when the image no longer exists or can't be downloaded.
 */
export async function ensureMirrored(pageId: string, key: string): Promise<ImageBody | null> {
  if (!ID_RE.test(pageId) || !ID_RE.test(key)) return null
  const pathname = `mirror/${pageId}/${key}`
  const useStore = process.env.PLANNER_DATA !== 'fake' // sample data never touches the real store

  if (useStore) try {
    const hit = await get(pathname, { access: 'private' })
    if (hit && hit.statusCode === 200) return { body: hit.stream, contentType: hit.blob.contentType }
  } catch (err) {
    console.error('Planner: image store read failed', err)
  }

  const file = (await getRepo().freshFiles(pageId).catch(() => [])).find((f) => f.key === key)
  if (!file) return null

  const downloaded = await download(file.url)
  if (!downloaded) return null

  if (useStore) try {
    await put(pathname, Buffer.from(downloaded.bytes), {
      access: 'private',
      contentType: downloaded.contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
    })
  } catch (err) {
    console.error('Planner: image store write failed', err)
  }
  return { body: downloaded.bytes, contentType: downloaded.contentType }
}

// Raster formats only: an SVG served from the app's own domain could run a script.
const RASTER = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/heic', 'image/heif'])

async function download(url: string): Promise<{ bytes: Uint8Array; contentType: string } | null> {
  // Fake data: placeholder files live in /public.
  if (url.startsWith('/fixtures/')) {
    const bytes = await readFile(path.join(process.cwd(), 'public', path.normalize(url).replace(/^(\.\.[/\\])+/, '')))
    return { bytes: new Uint8Array(bytes), contentType: 'image/jpeg' }
  }
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) })
    const contentType = res.headers.get('content-type')?.split(';')[0].trim() ?? ''
    if (!res.ok || !RASTER.has(contentType)) return null
    const bytes = new Uint8Array(await res.arrayBuffer())
    if (bytes.byteLength > MAX_BYTES) return null
    return { bytes, contentType }
  } catch {
    return null
  }
}
