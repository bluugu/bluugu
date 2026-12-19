// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

const requireUser = vi.fn()
vi.mock('@/lib/auth/require-user', () => ({ requireUser: () => requireUser() }))
const repo = { getItem: vi.fn(), createItem: vi.fn(), updateItem: vi.fn(), deleteItem: vi.fn(), createCollection: vi.fn() }
const invalidatePlanner = vi.fn()
vi.mock('@/lib/repo', () => ({ getRepo: () => repo, invalidatePlanner: () => invalidatePlanner() }))
vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw Object.assign(new Error('NEXT_REDIRECT'), { to }) } }))

import { saveItem, deleteItem, createCollection, moveItem } from './actions'
import { item } from '@/lib/test-helpers'

function fd(o: Record<string, string>) {
  const f = new FormData()
  for (const [k, v] of Object.entries(o)) f.set(k, v)
  return f
}
const newFd = () => fd({ title: 'New', type: 'Commission / Collab', start: '2026-12-01', end: '2026-12-17' })
const editFd = () => fd({ id: 'i1', lastEdited: 'T1', title: 'Edited', start: '2026-12-18' })

beforeEach(() => {
  vi.clearAllMocks()
  requireUser.mockResolvedValue({ email: 'o@x' })
})

describe('saveItem', () => {
  it('rejects invalid input without touching Notion', async () => {
    expect(await saveItem(null, fd({ title: '' }))).toMatchObject({ ok: false, reason: 'invalid', errors: { title: expect.any(String) } })
    expect(repo.createItem).not.toHaveBeenCalled()
  })
  it('creates, clears the cache and goes to the item’s day', async () => {
    repo.createItem.mockResolvedValue({ ok: true, id: 'n1' })
    await expect(saveItem(null, newFd())).rejects.toMatchObject({ to: '/?date=2026-12-17' })
    expect(invalidatePlanner).toHaveBeenCalled()
  })
  it('passes the opened version on edit and reports a conflict', async () => {
    repo.updateItem.mockResolvedValue({ ok: false, reason: 'conflict', message: 'changed' })
    expect(await saveItem(null, editFd())).toMatchObject({ ok: false, reason: 'conflict' })
    expect(repo.updateItem).toHaveBeenCalledWith('i1', expect.objectContaining({ title: 'Edited' }), 'T1')
    expect(invalidatePlanner).not.toHaveBeenCalled()
  })
  it('reports a Notion failure (even a thrown one)', async () => {
    repo.createItem.mockRejectedValue(new Error('down'))
    expect(await saveItem(null, newFd())).toMatchObject({ ok: false, reason: 'notion', message: expect.any(String) })
  })
  it('requires sign-in', async () => {
    requireUser.mockRejectedValue(new Error('NEXT_REDIRECT'))
    await expect(saveItem(null, newFd())).rejects.toThrow()
    expect(repo.createItem).not.toHaveBeenCalled()
  })
})

describe('deleteItem / createCollection', () => {
  it('trashes then returns to the timeline', async () => {
    repo.deleteItem.mockResolvedValue({ ok: true, id: 'i1' })
    await expect(deleteItem('i1')).rejects.toMatchObject({ to: '/' })
    expect(invalidatePlanner).toHaveBeenCalled()
  })
  it('reports a failed delete', async () => {
    repo.deleteItem.mockResolvedValue({ ok: false, reason: 'notion', message: 'nope' })
    expect(await deleteItem('i1')).toEqual({ ok: false, message: 'nope' })
  })
  it('creates a collection', async () => {
    repo.createCollection.mockResolvedValue({ ok: true, id: 'c9' })
    expect(await createCollection(fd({ name: 'SS27 Drop 02', line: 'bluu', season: 'SS27' }))).toEqual({ ok: true, id: 'c9' })
    expect(repo.createCollection).toHaveBeenCalledWith({ name: 'SS27 Drop 02', line: 'bluu', season: 'SS27' })
  })
  it('needs a collection name', async () => {
    expect(await createCollection(fd({ name: ' ' }))).toMatchObject({ ok: false })
  })
})

describe('moveItem (drag and drop)', () => {
  const tee = item({ id: 'tee', title: 'Eye tee', start: '2026-12-15', end: '2026-12-19', lastEdited: 'V1', images: [{ pageId: 'tee', fileKey: 'k1', name: 'a.jpg', src: '/x' }] })
  it('saves only the new dates, keeping the range length, and stays on the page', async () => {
    repo.getItem.mockResolvedValue(tee)
    repo.updateItem.mockResolvedValue({ ok: true, id: 'tee' })
    expect(await moveItem('tee', '2026-12-22', 'V1')).toEqual({ ok: true })
    expect(repo.updateItem).toHaveBeenCalledWith('tee', expect.objectContaining({ title: 'Eye tee', start: '2026-12-22', end: '2026-12-26', keepImageKeys: ['k1'], newUploadIds: [] }), 'V1')
    expect(invalidatePlanner).toHaveBeenCalled()
  })
  it('refuses when the item changed in Notion since the page loaded', async () => {
    repo.getItem.mockResolvedValue({ ...tee, lastEdited: 'V2' })
    expect(await moveItem('tee', '2026-12-22', 'V1')).toMatchObject({ ok: false, message: expect.stringContaining('changed in Notion') })
    expect(repo.updateItem).not.toHaveBeenCalled()
  })
  it('reports a missing item, a bad day and a Notion failure', async () => {
    repo.getItem.mockResolvedValue(null)
    expect(await moveItem('tee', '2026-12-22', 'V1')).toMatchObject({ ok: false })
    expect(await moveItem('tee', 'soon', 'V1')).toMatchObject({ ok: false })
    repo.getItem.mockResolvedValue(tee)
    repo.updateItem.mockRejectedValue(new Error('down'))
    expect(await moveItem('tee', '2026-12-22', 'V1')).toMatchObject({ ok: false, message: expect.any(String) })
    expect(invalidatePlanner).not.toHaveBeenCalled()
  })
  it('requires sign-in', async () => {
    requireUser.mockRejectedValue(new Error('NEXT_REDIRECT'))
    await expect(moveItem('tee', '2026-12-22', 'V1')).rejects.toThrow()
    expect(repo.getItem).not.toHaveBeenCalled()
  })
})
