import type { Collection, Item, Line } from '../domain'
import type { ItemInput } from '../notion/map'
import { fixtureFileUrl, fixtureImage, seedCollections, seedItems } from './fixtures'
import { CONFLICT_MESSAGE, type FreshFile, type PlannerRepo, type SaveResult } from './types'

let counter = 0
const stamp = () => new Date(Date.UTC(2026, 11, 1) + ++counter * 1000).toISOString()

/** In-memory repo for local development and e2e. */
export class FakeRepo implements PlannerRepo {
  private items: Item[] = seedItems()
  private collections: Collection[] = seedCollections()
  private uploads = new Map<string, number>()

  async listItems() { return structuredClone(this.items) }
  async listCollections() { return structuredClone(this.collections) }
  async getItem(id: string) { return structuredClone(this.items.find((i) => i.id === id) ?? null) }

  private build(id: string, input: ItemInput, prev?: Item): Item {
    const kept = (prev?.images ?? []).filter((im) => input.keepImageKeys.includes(im.fileKey))
      .sort((a, b) => input.keepImageKeys.indexOf(a.fileKey) - input.keepImageKeys.indexOf(b.fileKey))
    const added = input.newUploadIds.map((u) => fixtureImage(id, this.uploads.get(u) ?? 1))
    return {
      id, title: input.title, line: input.line, type: input.type, status: input.status,
      start: input.start, end: input.start ? input.end : null, collectionId: input.collectionId,
      images: [...kept, ...added], link: input.link, client: input.client, stage: input.stage,
      format: input.format, hook: input.hook, platform: input.platform, colour: input.colour, lastEdited: stamp(),
    }
  }

  async createItem(input: ItemInput): Promise<SaveResult> {
    const id = `new-${++counter}`
    this.items.push(this.build(id, input))
    return { ok: true, id }
  }

  async updateItem(id: string, input: ItemInput, openedLastEdited: string): Promise<SaveResult> {
    const i = this.items.findIndex((x) => x.id === id)
    if (i < 0) return { ok: false, reason: 'notion', message: 'That item no longer exists in Notion.' }
    if (this.items[i].lastEdited !== openedLastEdited) return { ok: false, reason: 'conflict', message: CONFLICT_MESSAGE }
    this.items[i] = this.build(id, input, this.items[i])
    return { ok: true, id }
  }

  async deleteItem(id: string): Promise<SaveResult> {
    this.items = this.items.filter((x) => x.id !== id)
    return { ok: true, id }
  }

  async createCollection(c: { name: string; line: Line | null; season: string | null }): Promise<SaveResult> {
    const id = `col-new-${++counter}`
    this.collections.push({ id, name: c.name, line: c.line, season: c.season, cover: null, link: null })
    return { ok: true, id }
  }

  async freshFiles(pageId: string): Promise<FreshFile[]> {
    const imgs = [...this.items, ...this.collections].flatMap((x) =>
      'images' in x ? x.images : x.cover ? [x.cover] : [],
    ).filter((im) => im.pageId === pageId)
    return imgs.flatMap((im) => {
      const url = fixtureFileUrl(im.fileKey)
      return url ? [{ key: im.fileKey, name: im.name, url }] : []
    })
  }

  async uploadImage(): Promise<{ uploadId: string }> {
    const id = `upload-${++counter}`
    this.uploads.set(id, (counter % 6) + 1)
    return { uploadId: id }
  }
}
