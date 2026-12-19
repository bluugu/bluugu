import type { PageObjectResponse } from '@notionhq/client'
import {
  LINES, TYPES, STATUSES, STAGES, EVENT_COLOURS, isOneOf,
  type Collection, type EventColour, type Item, type ItemType, type Line, type PlannerImage, type Stage, type Status,
} from '../domain'
import { createHash } from 'node:crypto'
import { fileKey, imageSrc } from '../images/keys'

export interface ItemInput {
  title: string
  line: Line | null
  type: ItemType | null
  status: Status | null
  start: string | null
  end: string | null
  collectionId: string | null
  link: string | null
  client: string | null
  stage: Stage | null
  format: string | null
  hook: string | null
  platform: string | null
  notes: string | null
  colour: EventColour | null
  newUploadIds: string[]
  keepImageKeys: string[]
}

/** A save that keeps everything as it is (images included, page body untouched); change fields on it before saving. */
export function itemToInput(item: Item): ItemInput {
  return {
    title: item.title, line: item.line, type: item.type, status: item.status, start: item.start, end: item.end,
    collectionId: item.collectionId, link: item.link, client: item.client, stage: item.stage, format: item.format,
    hook: item.hook, platform: item.platform, notes: null, colour: item.colour,
    newUploadIds: [], keepImageKeys: item.images.map((i) => i.fileKey),
  }
}

export function emptyInput(): ItemInput {
  return {
    title: '', line: null, type: null, status: null, start: null, end: null, collectionId: null,
    link: null, client: null, stage: null, format: null, hook: null, platform: null, notes: null, colour: null,
    newUploadIds: [], keepImageKeys: [],
  }
}

// Loose view of a property: we read defensively so messy rows never crash.
type Prop = { type?: string; [k: string]: unknown }

function prop(page: PageObjectResponse, name: string): Prop | undefined {
  return (page.properties as Record<string, Prop>)[name]
}

function plain(rich: unknown): string {
  if (!Array.isArray(rich)) return ''
  return rich.map((r) => (r && typeof r === 'object' && 'plain_text' in r ? String(r.plain_text) : '')).join('')
}

function textOf(page: PageObjectResponse, name: string): string | null {
  const p = prop(page, name)
  if (!p) return null
  const v = p.type === 'title' ? plain(p.title) : p.type === 'rich_text' ? plain(p.rich_text) : ''
  return v.trim() ? v : null
}

function selectName(page: PageObjectResponse, name: string): string | null {
  const p = prop(page, name)
  if (!p) return null
  const v = (p.type === 'select' ? p.select : p.type === 'status' ? p.status : null) as { name?: string } | null
  return v?.name ?? textOf(page, name)
}

function pick<T extends string>(list: readonly T[], v: string | null): T | null {
  return isOneOf(list, v) ? v : null
}

function dateRange(page: PageObjectResponse): { start: string | null; end: string | null } {
  const p = prop(page, 'Date')
  const d = (p?.type === 'date' ? p.date : null) as { start?: string | null; end?: string | null } | null
  const cut = (s?: string | null) => (s ? s.slice(0, 10) : null)
  return { start: cut(d?.start), end: cut(d?.end) }
}

function urlOf(page: PageObjectResponse, name: string): string | null {
  const p = prop(page, name)
  return p?.type === 'url' && typeof p.url === 'string' && p.url ? p.url : null
}

function firstRelation(page: PageObjectResponse, name: string): string | null {
  const p = prop(page, name)
  const r = p?.type === 'relation' && Array.isArray(p.relation) ? (p.relation as { id: string }[]) : []
  return r[0]?.id ?? null
}

/** Server-only: the files on a page with their current (signed) URLs. */
export function filesOf(page: PageObjectResponse, name: 'Images' | 'Cover'): { key: string; name: string; url: string }[] {
  const p = prop(page, name)
  if (p?.type !== 'files' || !Array.isArray(p.files)) return []
  const out: { key: string; name: string; url: string }[] = []
  for (const f of p.files as { name?: string; type?: string; file?: { url: string }; external?: { url: string } }[]) {
    const url = f.type === 'file' ? f.file?.url : f.type === 'external' ? f.external?.url : undefined
    if (url) out.push({ key: fileKey(url), name: f.name ?? 'image', url })
  }
  return out
}

function imagesOf(page: PageObjectResponse, name: 'Images' | 'Cover'): PlannerImage[] {
  return filesOf(page, name).map((f) => ({ pageId: page.id, fileKey: f.key, name: f.name, src: imageSrc(page.id, f.key) }))
}

/**
 * Version stamp used for the "changed in Notion" check. Notion rounds last_edited_time
 * to the minute, so a fingerprint of the property values is added to catch
 * same-minute edits. File URLs are re-signed on every read, so files count by key.
 */
export function versionOf(page: PageObjectResponse): string {
  const props: Record<string, unknown> = {}
  for (const [name, p] of Object.entries(page.properties as Record<string, Prop>)) {
    props[name] = p?.type === 'files' ? filesOf(page, name as 'Images').map((f) => f.key) : p
  }
  const hash = createHash('sha1').update(JSON.stringify(props)).digest('hex').slice(0, 12)
  return `${page.last_edited_time}#${hash}`
}

export function pageToItem(page: PageObjectResponse): Item {
  const { start, end } = dateRange(page)
  return {
    id: page.id,
    title: textOf(page, 'Title') ?? 'Untitled',
    line: pick(LINES, selectName(page, 'Line')),
    type: pick(TYPES, selectName(page, 'Type')),
    status: pick(STATUSES, selectName(page, 'Status')),
    start,
    end: start ? end : null,
    collectionId: firstRelation(page, 'Collection'),
    images: imagesOf(page, 'Images'),
    link: urlOf(page, 'Link'),
    client: textOf(page, 'Client'),
    stage: pick(STAGES, selectName(page, 'Stage')),
    format: selectName(page, 'Format'),
    hook: textOf(page, 'Hook'),
    platform: selectName(page, 'Platform'),
    colour: pick(EVENT_COLOURS, selectName(page, 'Colour')),
    lastEdited: versionOf(page),
  }
}

export function pageToCollection(page: PageObjectResponse): Collection {
  return {
    id: page.id,
    name: textOf(page, 'Name') ?? 'Untitled',
    line: pick(LINES, selectName(page, 'Line')),
    season: selectName(page, 'Season'),
    cover: imagesOf(page, 'Cover')[0] ?? null,
    link: urlOf(page, 'Link'),
  }
}

const sel = (v: string | null) => ({ select: v ? { name: v } : null })
const rich = (v: string | null) => ({ rich_text: v ? [{ text: { content: v } }] : [] })

/** Notion property payload for an item. Images are handled by the repo. */
export function itemInputToProperties(input: ItemInput): Record<string, unknown> {
  return {
    Title: { title: [{ text: { content: input.title } }] },
    Date: { date: input.start ? { start: input.start, end: input.end ?? null } : null },
    Line: sel(input.line),
    Type: sel(input.type),
    Status: sel(input.status),
    Stage: sel(input.stage),
    Format: sel(input.format),
    Platform: sel(input.platform),
    Hook: rich(input.hook),
    Client: rich(input.client),
    Link: { url: input.link || null },
    Collection: { relation: input.collectionId ? [{ id: input.collectionId }] : [] },
    Colour: sel(input.colour),
  }
}

const norm = (v: string | null | undefined) => (v ? v : null)

/**
 * Only the properties the person actually changed, compared with the item as it is
 * in Notion now. Anything the form can't show (an unknown Status, a Format the app
 * doesn't list) stays untouched in Notion.
 */
export function changedProperties(input: ItemInput, before: Item): Record<string, unknown> {
  const all = itemInputToProperties(input)
  const same: Record<string, boolean> = {
    Title: input.title === before.title,
    Date: norm(input.start) === before.start && (input.start ? norm(input.end) : null) === before.end,
    Line: norm(input.line) === before.line,
    Type: norm(input.type) === before.type,
    Status: norm(input.status) === before.status,
    Stage: norm(input.stage) === before.stage,
    Format: norm(input.format) === before.format,
    Platform: norm(input.platform) === before.platform,
    Hook: norm(input.hook) === before.hook,
    Client: norm(input.client) === before.client,
    Link: norm(input.link) === before.link,
    Collection: norm(input.collectionId) === before.collectionId,
    Colour: norm(input.colour) === before.colour,
  }
  return Object.fromEntries(Object.entries(all).filter(([k]) => !same[k]))
}
