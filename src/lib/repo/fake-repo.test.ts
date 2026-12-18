// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { FakeRepo } from './fake-repo'
import { emptyInput } from '../notion/map'

describe('FakeRepo', () => {
  it('seeds December 2026 sample data with commissions and a messy row', async () => {
    const repo = new FakeRepo()
    const items = await repo.listItems()
    expect(items.length).toBeGreaterThan(8)
    expect(items.filter((i) => i.type === 'Commission / Collab').map((i) => i.stage)).toEqual(expect.arrayContaining(['Revisions', '3D / Sampling']))
    expect(items.some((i) => i.type === null && i.title === 'Untitled')).toBe(true)
    expect((await repo.listCollections()).length).toBeGreaterThan(0)
  })
  it('creates, conflicts, updates and deletes', async () => {
    const repo = new FakeRepo()
    const r = await repo.createItem({ ...emptyInput(), title: 'New', start: '2026-12-20' })
    expect(r.ok).toBe(true)
    const id = (r as { id: string }).id
    const got = (await repo.getItem(id))!
    expect(await repo.updateItem(id, { ...emptyInput(), title: 'X' }, 'stale')).toMatchObject({ ok: false, reason: 'conflict' })
    expect(await repo.updateItem(id, { ...emptyInput(), title: 'X' }, got.lastEdited)).toEqual({ ok: true, id })
    expect((await repo.getItem(id))!.title).toBe('X')
    await repo.deleteItem(id)
    expect(await repo.getItem(id)).toBeNull()
  })
})
