import 'server-only'
import { revalidateTag, unstable_cache } from 'next/cache'
import type { Collection, Item } from '../domain'
import { FakeRepo } from './fake-repo'
import { NotionRepo, notionClientFromEnv } from './notion-repo'
import type { PlannerRepo } from './types'

export type { PlannerRepo, SaveResult } from './types'

const TAG = 'planner'

// One repo per server instance (FakeRepo must keep its in-memory edits).
const g = globalThis as unknown as { __plannerRepo?: PlannerRepo }

export function getRepo(): PlannerRepo {
  if (!g.__plannerRepo) {
    g.__plannerRepo = process.env.PLANNER_DATA === 'fake'
      ? new FakeRepo()
      : new NotionRepo(notionClientFromEnv(), {
          plannerDs: process.env.NOTION_PLANNER_DS_ID ?? '',
          collectionsDs: process.env.NOTION_COLLECTIONS_DS_ID ?? '',
        })
  }
  return g.__plannerRepo
}

export interface PlannerData {
  items: Item[]
  collections: Collection[]
  syncedAt: string
  stale: boolean
}

const readFresh = unstable_cache(
  async (): Promise<Omit<PlannerData, 'stale'>> => {
    const repo = getRepo()
    const [items, collections] = await Promise.all([repo.listItems(), repo.listCollections()])
    return { items, collections, syncedAt: new Date().toISOString() }
  },
  ['planner-data'],
  { revalidate: 60, tags: [TAG] },
)

let lastGood: Omit<PlannerData, 'stale'> | null = null

/** Items and collections, cached 60s. If Notion fails, the last good copy (or empty) marked stale. */
export async function getPlannerData(): Promise<PlannerData> {
  try {
    const fresh = await readFresh()
    lastGood = fresh
    return { ...fresh, stale: false }
  } catch (err) {
    console.error('Planner: Notion read failed', err)
    if (lastGood) return { ...lastGood, stale: true }
    return { items: [], collections: [], syncedAt: new Date(0).toISOString(), stale: true }
  }
}

export function invalidatePlanner(): void {
  revalidateTag(TAG, { expire: 0 })
}

export type ItemForEdit = { status: 'ok'; item: Item } | { status: 'missing' } | { status: 'unreachable' }

/** One item read fresh for the edit form. A Notion outage becomes a state, never a thrown error. */
export async function getItemForEdit(id: string): Promise<ItemForEdit> {
  try {
    const item = await getRepo().getItem(id)
    return item ? { status: 'ok', item } : { status: 'missing' }
  } catch (err) {
    console.error('Planner: Notion read failed for item', err)
    return { status: 'unreachable' }
  }
}
