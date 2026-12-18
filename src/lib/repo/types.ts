import type { Collection, Item, Line } from '../domain'
import type { ItemInput } from '../notion/map'

export type { ItemInput }

export type SaveResult = { ok: true; id: string } | { ok: false; reason: 'conflict' | 'notion'; message: string }

export interface FreshFile { key: string; name: string; url: string }

export interface PlannerRepo {
  listItems(): Promise<Item[]>
  listCollections(): Promise<Collection[]>
  getItem(id: string): Promise<Item | null>
  createItem(input: ItemInput): Promise<SaveResult>
  updateItem(id: string, input: ItemInput, openedLastEdited: string): Promise<SaveResult>
  deleteItem(id: string): Promise<SaveResult>
  createCollection(c: { name: string; line: Line | null; season: string | null }): Promise<SaveResult>
  freshFiles(pageId: string): Promise<FreshFile[]>
  uploadImage(file: Blob, name: string): Promise<{ uploadId: string }>
}

export const CONFLICT_MESSAGE = 'This item changed in Notion since you opened it'

export function notionMessage(err: unknown): string {
  const m = err instanceof Error ? err.message : String(err)
  return m ? `Notion didn't accept that: ${m}` : "Couldn't reach Notion. Please try again."
}
