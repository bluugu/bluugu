// @vitest-environment node
import { describe, it, expect } from 'vitest'
import type { PageObjectResponse } from '@notionhq/client'
import fixtures from './__fixtures__/pages.json'
import { pageToItem, pageToCollection, filesOf, itemInputToProperties, emptyInput, itemToInput, changedProperties } from './map'
import { fileKey } from '../images/keys'

const page = (k: keyof typeof fixtures) => fixtures[k] as unknown as PageObjectResponse
const fullRowFirstUrl = 'https://prod-files-secure.s3.us-west-2.amazonaws.com/abc/front.jpg?X-Amz-Signature=1'

describe('pageToItem', () => {
  it('maps a full row', () => {
    const it0 = pageToItem(page('fullRow'))
    expect(it0).toMatchObject({ title: 'SS27 Drop 01', line: 'bluu', type: 'Product drop', status: 'Ready', start: '2026-12-21', end: null, link: 'https://bluugu.com/ss27', collectionId: 'cccccccc-0000-0000-0000-000000000001', })
    expect(it0.lastEdited.startsWith('2026-12-10T09:00:00.000Z')).toBe(true)
    expect(it0.images).toHaveLength(2)
    expect(it0.images[0].src).toBe(`/api/img/${page('fullRow').id}/${fileKey(fullRowFirstUrl)}`)
  })
  it('never leaks raw file URLs', () => {
    const s = JSON.stringify(pageToItem(page('fullRow')))
    expect(s).not.toContain('s3')
    expect(s).not.toContain('example.com')
  })
  it('keeps the date part of datetimes', () => {
    const it0 = pageToItem(page('rowWithDatetime'))
    expect(it0.start).toBe('2026-12-18')
    expect(it0.end).toBe('2026-12-20')
    expect(it0).toMatchObject({ format: 'reel', platform: 'instagram', hook: 'Wait for it' })
  })
  it('tolerates a messy row', () => {
    expect(pageToItem(page('messyRow'))).toMatchObject({ title: 'Untitled', line: null, type: null, status: null, stage: null, start: null, end: null, images: [] })
  })
  it('drops unknown select values, reads status-typed Status', () => {
    const it0 = pageToItem(page('unknownSelectRow'))
    expect(it0.type).toBeNull()
    expect(it0.status).toBe('In progress')
    expect(it0.stage).toBe('Revisions')
  })
})

describe('pageToCollection / filesOf', () => {
  it('maps a collection with a private cover', () => {
    const c = pageToCollection(page('collection'))
    expect(c).toMatchObject({ name: 'SS27 Drop', line: 'bluu', season: 'SS27', link: null })
    expect(c.cover?.src).toMatch(/^\/api\/img\/cccccccc-0000-0000-0000-000000000001\/[0-9a-f]{16}$/)
  })
  it('lists fresh files server-side', () => {
    const f = filesOf(page('fullRow'), 'Images')
    expect(f[0]).toEqual({ key: fileKey(fullRowFirstUrl), name: 'front.jpg', url: fullRowFirstUrl })
    expect(filesOf(page('messyRow'), 'Images')).toEqual([])
  })
})

describe('itemInputToProperties', () => {
  const input = (o: Partial<ReturnType<typeof emptyInput>>) => ({ ...emptyInput(), title: 'x', ...o })
  it('writes date ranges', () => {
    expect(itemInputToProperties(input({ start: '2026-12-01', end: '2026-12-17' })).Date).toEqual({ date: { start: '2026-12-01', end: '2026-12-17' } })
    expect(itemInputToProperties(input({ start: null })).Date).toEqual({ date: null })
  })
  it('clears blank selects', () => {
    expect(itemInputToProperties(input({ line: null })).Line).toEqual({ select: null })
    expect(itemInputToProperties(input({ line: '()gu' })).Line).toEqual({ select: { name: '()gu' } })
  })
  it('writes title, relation and text', () => {
    const p = itemInputToProperties(input({ title: 'Hi', collectionId: 'c1', client: 'ORR', link: '' }))
    expect(p.Title).toEqual({ title: [{ text: { content: 'Hi' } }] })
    expect(p.Collection).toEqual({ relation: [{ id: 'c1' }] })
    expect(p.Client).toEqual({ rich_text: [{ text: { content: 'ORR' } }] })
    expect(p.Link).toEqual({ url: null })
    expect(p).not.toHaveProperty('Images')
  })
})

describe('itemToInput', () => {
  it('turns an item back into a save that changes nothing but what you change', () => {
    const before = pageToItem(page('fullRow'))
    const input = itemToInput(before)
    expect(input.keepImageKeys).toEqual(before.images.map((i) => i.fileKey))
    expect(input.newUploadIds).toEqual([])
    expect(input.notes).toBeNull()
    expect(changedProperties(input, before)).toEqual({})
    expect(Object.keys(changedProperties({ ...input, start: '2027-01-05', end: null }, before))).toEqual(['Date'])
  })
})

describe('event colour in Notion', () => {
  const withColour = (name: string | null) => {
    const p = structuredClone(page('fullRow')) as unknown as { properties: Record<string, unknown> }
    p.properties.Colour = { id: 'col', type: 'select', select: name ? { id: 'x', name, color: 'blue' } : null }
    return p as unknown as PageObjectResponse
  }
  it('reads the Colour select, ignoring names it does not know', () => {
    expect(pageToItem(withColour('Blue')).colour).toBe('Blue')
    expect(pageToItem(withColour('Teal')).colour).toBeNull()
    expect(pageToItem(page('fullRow')).colour).toBeNull()
  })
  it('writes Colour, and only when it changed', () => {
    expect(itemInputToProperties({ ...emptyInput(), title: 'x', colour: 'Purple' }).Colour).toEqual({ select: { name: 'Purple' } })
    const before = pageToItem(withColour('Blue'))
    expect(changedProperties(itemToInput(before), before)).toEqual({})
    expect(Object.keys(changedProperties({ ...itemToInput(before), colour: 'Red' }, before))).toEqual(['Colour'])
  })
})
