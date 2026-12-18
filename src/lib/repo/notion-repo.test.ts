// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import fixtures from '../notion/__fixtures__/pages.json'
import { NotionRepo, type NotionLike } from './notion-repo'
import { emptyInput, pageToItem, versionOf } from '../notion/map'

const full = fixtures.fullRow
const id = full.id

function page(i: number) {
  return { ...fixtures.messyRow, id: `p-${i}` }
}

function makeClient(over: Partial<Record<string, unknown>> = {}) {
  const query = vi.fn(async ({ start_cursor }: { start_cursor?: string }) =>
    start_cursor
      ? { results: Array.from({ length: 50 }, (_, i) => page(100 + i)), has_more: false, next_cursor: null }
      : { results: Array.from({ length: 100 }, (_, i) => page(i)), has_more: true, next_cursor: 'c2' },
  )
  const client = {
    dataSources: { query },
    pages: {
      retrieve: vi.fn(async () => full),
      create: vi.fn(async () => ({ id: 'new-id' })),
      update: vi.fn(async () => ({ id })),
    },
    fileUploads: {
      create: vi.fn(async () => ({ id: 'u1', status: 'uploaded' })),
      retrieve: vi.fn(async () => ({ id: 'u1', status: 'uploaded' })),
      send: vi.fn(async () => ({ id: 'u1', status: 'uploaded' })),
    },
    ...over,
  }
  return client as unknown as NotionLike & typeof client
}

const input = (o: Partial<ReturnType<typeof emptyInput>> = {}) => ({ ...emptyInput(), title: 'x', ...o })
let client: ReturnType<typeof makeClient>
let repo: NotionRepo

beforeEach(() => {
  client = makeClient()
  repo = new NotionRepo(client, { plannerDs: 'ds-p', collectionsDs: 'ds-c' }, { baseMs: 1 })
})

describe('NotionRepo', () => {
  it('follows pagination', async () => {
    expect(await repo.listItems()).toHaveLength(150)
    expect(client.dataSources.query).toHaveBeenCalledWith(expect.objectContaining({ data_source_id: 'ds-p', start_cursor: 'c2' }))
  })

  it('refuses to overwrite an item edited in Notion', async () => {
    expect(await repo.updateItem(id, input(), 'OLD')).toEqual({ ok: false, reason: 'conflict', message: expect.any(String) })
    expect(client.pages.update).not.toHaveBeenCalled()
  })

  it('keeps Notion values the form does not know when saving', async () => {
    const onHold = { ...full, properties: { ...full.properties, Status: { id: 's', type: 'select', select: { id: 'x', name: 'On hold', color: 'default' } } } }
    client.pages.retrieve.mockResolvedValue(onHold as never)
    const opened = pageToItem(onHold as never)
    const res = await repo.updateItem(id, input({ ...opened, title: 'New title', keepImageKeys: repo.keysOf(onHold as never), newUploadIds: [] }), versionOf(onHold as never))
    expect(res).toEqual({ ok: true, id })
    const sent = (client.pages.update.mock.calls[0] as unknown as [{ properties: Record<string, unknown> }])[0].properties
    expect(sent).toHaveProperty('Title')
    expect(sent).not.toHaveProperty('Status')
    expect(sent).not.toHaveProperty('Line')
  })

  it('spots a Notion edit made in the same minute the form was opened', async () => {
    const opened = versionOf(full as never)
    const edited = { ...full, properties: { ...full.properties, Title: { id: 'title', type: 'title', title: [{ type: 'text', plain_text: 'Changed', text: { content: 'Changed' } }] } } }
    client.pages.retrieve.mockResolvedValue(edited as never)
    expect(await repo.updateItem(id, input(), opened)).toEqual({ ok: false, reason: 'conflict', message: expect.any(String) })
    expect(client.pages.update).not.toHaveBeenCalled()
  })

  it('updates properties only, never the page body', async () => {
    expect(await repo.updateItem(id, input({ notes: 'ignored on edit' }), versionOf(full as never))).toEqual({ ok: true, id })
    expect(client.pages.update).toHaveBeenCalledTimes(1)
    expect(client.pages.update).not.toHaveBeenCalledWith(expect.objectContaining({ children: expect.anything() }))
  })

  it('leaves images alone when nothing changed', async () => {
    const keys = repo.keysOf(full as never)
    await repo.updateItem(id, input({ keepImageKeys: keys }), versionOf(full as never))
    const props = (client.pages.update.mock.calls[0] as unknown as [{ properties: Record<string, unknown> }])[0].properties
    expect(props).not.toHaveProperty('Images')
  })

  it('rebuilds images: kept first in order, then new uploads', async () => {
    const [front, side] = repo.keysOf(full as never)
    await repo.updateItem(id, input({ keepImageKeys: [side, front], newUploadIds: ['u9'] }), versionOf(full as never))
    const props = (client.pages.update.mock.calls[0] as unknown as [{ properties: { Images: { files: unknown[] } } }])[0].properties
    expect(props.Images.files).toEqual([
      { name: 'side.jpg', type: 'external', external: { url: 'https://example.com/side.jpg' } },
      { name: 'front.jpg', type: 'file_upload', file_upload: { id: 'u1' } },
      { type: 'file_upload', file_upload: { id: 'u9' } },
    ])
    // the Notion-hosted file is re-sent through an external_url upload
    expect(client.fileUploads.create).toHaveBeenCalledWith(expect.objectContaining({ mode: 'external_url' }))
  })

  it('creates with notes as one paragraph', async () => {
    expect(await repo.createItem(input({ notes: 'Owner: Lucius' }))).toEqual({ ok: true, id: 'new-id' })
    expect(client.pages.create).toHaveBeenCalledWith(expect.objectContaining({
      parent: { type: 'data_source_id', data_source_id: 'ds-p' },
      children: [expect.objectContaining({ type: 'paragraph' })],
    }))
  })

  it('deletes by moving to trash', async () => {
    expect(await repo.deleteItem(id)).toEqual({ ok: true, id })
    expect(client.pages.update).toHaveBeenCalledWith({ page_id: id, in_trash: true })
  })

  it('reports Notion errors without throwing', async () => {
    client.pages.create.mockRejectedValue(Object.assign(new Error('validation failed'), { status: 400 }))
    expect(await repo.createItem(input())).toMatchObject({ ok: false, reason: 'notion' })
  })

  it('uploads an image in a single part', async () => {
    expect(await repo.uploadImage(new Blob(['x'], { type: 'image/jpeg' }), 'a.jpg')).toEqual({ uploadId: 'u1' })
    expect(client.fileUploads.create).toHaveBeenCalledWith(expect.objectContaining({ mode: 'single_part', filename: 'a.jpg' }))
    expect(client.fileUploads.send).toHaveBeenCalledWith(expect.objectContaining({ file_upload_id: 'u1' }))
  })
})
