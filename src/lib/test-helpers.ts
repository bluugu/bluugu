import type { Item } from './domain'

let n = 0
/** Build an Item for tests with sensible blanks. */
export function item(over: Partial<Item> = {}): Item {
  n += 1
  return {
    id: over.id ?? `i${n}`,
    title: 'Item',
    line: null,
    type: null,
    status: null,
    start: '2026-12-18',
    end: null,
    collectionId: null,
    images: [],
    link: null,
    client: null,
    stage: null,
    format: null,
    hook: null,
    platform: null,
    colour: null,
    lastEdited: '2026-12-01T00:00:00.000Z',
    ...over,
  }
}
