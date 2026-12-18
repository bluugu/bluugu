// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('next/cache', () => ({
  unstable_cache: (fn: () => unknown) => fn,
  revalidateTag: vi.fn(),
}))

const listItems = vi.fn()
const listCollections = vi.fn()
vi.mock('./notion-repo', () => ({
  NotionRepo: class { listItems = listItems; listCollections = listCollections },
  notionClientFromEnv: () => ({}),
}))

beforeEach(() => {
  vi.resetModules()
  listItems.mockReset()
  listCollections.mockReset()
  delete process.env.PLANNER_DATA
  delete (globalThis as { __plannerRepo?: unknown }).__plannerRepo
})

describe('getPlannerData', () => {
  it('returns empty and stale when Notion is down with no prior data', async () => {
    listItems.mockRejectedValue(new Error('down'))
    listCollections.mockResolvedValue([])
    const { getPlannerData } = await import('./index')
    expect(await getPlannerData()).toMatchObject({ items: [], collections: [], stale: true })
  })
  it('falls back to the last good data when Notion goes down', async () => {
    listItems.mockResolvedValueOnce([{ id: 'a' }]).mockRejectedValue(new Error('down'))
    listCollections.mockResolvedValue([])
    const { getPlannerData } = await import('./index')
    const first = await getPlannerData()
    expect(first).toMatchObject({ stale: false, items: [{ id: 'a' }] })
    const second = await getPlannerData()
    expect(second).toMatchObject({ stale: true, items: [{ id: 'a' }], syncedAt: first.syncedAt })
  })
  it('uses the fake repo when PLANNER_DATA=fake', async () => {
    process.env.PLANNER_DATA = 'fake'
    const { getRepo } = await import('./index')
    expect(getRepo().constructor.name).toBe('FakeRepo')
  })
})
