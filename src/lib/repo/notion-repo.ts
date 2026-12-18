import { Client, type PageObjectResponse } from '@notionhq/client'
import type { Collection, Item, Line } from '../domain'
import { changedProperties, filesOf, itemInputToProperties, pageToCollection, pageToItem, versionOf, type ItemInput } from '../notion/map'
import { withRetry, type RetryOptions } from '../notion/retry'
import { CONFLICT_MESSAGE, notionMessage, type FreshFile, type PlannerRepo, type SaveResult } from './types'

/** The slice of the Notion SDK this repo uses (lets tests pass a mock). */
export type NotionLike = Pick<Client, 'dataSources' | 'pages' | 'fileUploads'>

export function notionClientFromEnv(): NotionLike {
  // Retries are handled by withRetry, so the SDK's own are switched off.
  return new Client({ auth: process.env.NOTION_TOKEN, retry: false })
}

type FileEntry =
  | { name?: string; type: 'external'; external: { url: string } }
  | { name?: string; type: 'file_upload'; file_upload: { id: string } }

export class NotionRepo implements PlannerRepo {
  constructor(
    private client: NotionLike,
    private ids: { plannerDs: string; collectionsDs: string },
    private retry: RetryOptions = {},
  ) {}

  private call<T>(fn: () => Promise<T>): Promise<T> {
    return withRetry(fn, this.retry)
  }

  private async queryAll(dataSourceId: string): Promise<PageObjectResponse[]> {
    const out: PageObjectResponse[] = []
    let cursor: string | undefined
    do {
      const res = await this.call(() =>
        this.client.dataSources.query({ data_source_id: dataSourceId, start_cursor: cursor, page_size: 100 }),
      )
      for (const r of res.results) if (r.object === 'page' && 'properties' in r) out.push(r as PageObjectResponse)
      cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined
    } while (cursor)
    return out
  }

  async listItems(): Promise<Item[]> {
    return (await this.queryAll(this.ids.plannerDs)).map(pageToItem)
  }

  async listCollections(): Promise<Collection[]> {
    return (await this.queryAll(this.ids.collectionsDs)).map(pageToCollection)
  }

  private async getPage(id: string): Promise<PageObjectResponse> {
    return (await this.call(() => this.client.pages.retrieve({ page_id: id }))) as PageObjectResponse
  }

  async getItem(id: string): Promise<Item | null> {
    try {
      const p = await this.getPage(id)
      return p.in_trash ? null : pageToItem(p)
    } catch (err) {
      if ((err as { status?: number }).status === 404) return null
      throw err
    }
  }

  /** Image keys currently on a page, in order. */
  keysOf(page: PageObjectResponse): string[] {
    return filesOf(page, 'Images').map((f) => f.key)
  }

  async createItem(input: ItemInput): Promise<SaveResult> {
    try {
      const properties = itemInputToProperties(input)
      if (input.newUploadIds.length) properties.Images = { files: input.newUploadIds.map(uploadEntry) }
      const notes = input.notes?.trim()
      const res = await this.call(() =>
        this.client.pages.create({
          parent: { type: 'data_source_id', data_source_id: this.ids.plannerDs },
          properties: properties as never,
          ...(notes
            ? { children: [{ object: 'block', type: 'paragraph', paragraph: { rich_text: [{ type: 'text', text: { content: notes } }] } }] }
            : {}),
        }),
      )
      return { ok: true, id: res.id }
    } catch (err) {
      return { ok: false, reason: 'notion', message: notionMessage(err) }
    }
  }

  async updateItem(id: string, input: ItemInput, openedLastEdited: string): Promise<SaveResult> {
    try {
      const current = await this.getPage(id)
      if (versionOf(current) !== openedLastEdited) return { ok: false, reason: 'conflict', message: CONFLICT_MESSAGE }
      // Properties only, and only the changed ones: the page body (Idea / Why / To-do)
      // and values the form can't show are never touched.
      const properties = changedProperties(input, pageToItem(current))
      const images = await this.rebuildImages(current, input)
      if (images) properties.Images = { files: images }
      if (Object.keys(properties).length === 0) return { ok: true, id }
      await this.call(() => this.client.pages.update({ page_id: id, properties: properties as never }))
      return { ok: true, id }
    } catch (err) {
      return { ok: false, reason: 'notion', message: notionMessage(err) }
    }
  }

  /** New Images list, or null when nothing changed. Kept files first (in keep order), then uploads. */
  private async rebuildImages(page: PageObjectResponse, input: ItemInput): Promise<FileEntry[] | null> {
    const files = filesOf(page, 'Images')
    const currentKeys = files.map((f) => f.key)
    const unchanged = input.newUploadIds.length === 0 && input.keepImageKeys.join() === currentKeys.join()
    if (unchanged) return null
    const raw = rawFiles(page)
    const out: FileEntry[] = []
    for (const key of input.keepImageKeys) {
      const i = currentKeys.indexOf(key)
      if (i < 0) continue
      const f = raw[i]
      if (f.type === 'external') out.push({ name: f.name, type: 'external', external: { url: f.url } })
      else {
        // Notion-hosted files can't be re-sent as-is (their URLs expire), so they are
        // re-imported from their fresh signed URL. Verify against live Notion in Task 11.
        const id = await this.importUrl(f.url, f.name)
        out.push({ name: f.name, type: 'file_upload', file_upload: { id } })
      }
    }
    for (const u of input.newUploadIds) out.push(uploadEntry(u))
    return out
  }

  /** Copy a file into Notion from a URL (used for kept images and the ORR import). */
  async importUrl(url: string, name: string): Promise<string> {
    const created = await this.call(() =>
      this.client.fileUploads.create({ mode: 'external_url', external_url: url, filename: name }),
    )
    let status = (created as { status?: string }).status
    for (let i = 0; status !== 'uploaded' && i < 10; i++) {
      if (status === 'failed' || status === 'expired') throw new Error(`Couldn't copy image ${name}`)
      await new Promise((r) => setTimeout(r, 500))
      status = (await this.call(() => this.client.fileUploads.retrieve({ file_upload_id: created.id }))).status
    }
    if (status !== 'uploaded') throw new Error(`Image ${name} took too long to copy`)
    return created.id
  }

  async deleteItem(id: string): Promise<SaveResult> {
    try {
      await this.call(() => this.client.pages.update({ page_id: id, in_trash: true }))
      return { ok: true, id }
    } catch (err) {
      return { ok: false, reason: 'notion', message: notionMessage(err) }
    }
  }

  async createCollection(c: { name: string; line: Line | null; season: string | null }): Promise<SaveResult> {
    try {
      const res = await this.call(() =>
        this.client.pages.create({
          parent: { type: 'data_source_id', data_source_id: this.ids.collectionsDs },
          properties: {
            Name: { title: [{ text: { content: c.name } }] },
            Line: { select: c.line ? { name: c.line } : null },
            Season: { select: c.season ? { name: c.season } : null },
          } as never,
        }),
      )
      return { ok: true, id: res.id }
    } catch (err) {
      return { ok: false, reason: 'notion', message: notionMessage(err) }
    }
  }

  async freshFiles(pageId: string): Promise<FreshFile[]> {
    const p = await this.getPage(pageId)
    return [...filesOf(p, 'Images'), ...filesOf(p, 'Cover')]
  }

  async uploadImage(file: Blob, name: string): Promise<{ uploadId: string }> {
    const created = await this.call(() =>
      this.client.fileUploads.create({ mode: 'single_part', filename: name, content_type: file.type || 'image/jpeg' }),
    )
    await this.call(() => this.client.fileUploads.send({ file_upload_id: created.id, file: { filename: name, data: file } }))
    return { uploadId: created.id }
  }
}

function uploadEntry(id: string): FileEntry {
  return { type: 'file_upload', file_upload: { id } }
}

function rawFiles(page: PageObjectResponse): { name: string; type: 'file' | 'external'; url: string }[] {
  const p = (page.properties as Record<string, { type?: string; files?: unknown[] }>).Images
  if (p?.type !== 'files' || !Array.isArray(p.files)) return []
  const out: { name: string; type: 'file' | 'external'; url: string }[] = []
  for (const f of p.files as { name?: string; type?: string; file?: { url: string }; external?: { url: string } }[]) {
    if (f.type === 'file' && f.file?.url) out.push({ name: f.name ?? 'image', type: 'file', url: f.file.url })
    else if (f.type === 'external' && f.external?.url) out.push({ name: f.name ?? 'image', type: 'external', url: f.external.url })
  }
  return out
}
