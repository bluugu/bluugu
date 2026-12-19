'use server'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth/require-user'
import { getRepo, invalidatePlanner } from '@/lib/repo'
import { formToInput } from '@/lib/item-form'
import { CONFLICT_MESSAGE, notionMessage } from '@/lib/repo/types'
import { LINES, isOneOf, type Line } from '@/lib/domain'
import { isDateString } from '@/lib/dates'
import { movedDates } from '@/lib/timeline'
import { itemToInput } from '@/lib/notion/map'

export type SaveState =
  | null
  | { ok: false; reason: 'invalid' | 'conflict' | 'notion'; message: string; errors?: Record<string, string> }

/** Create or update an item in Notion, then go to its day on the timeline. */
export async function saveItem(_prev: SaveState, fd: FormData): Promise<SaveState> {
  await requireUser()
  const parsed = formToInput(fd)
  if (!parsed.ok) return { ok: false, reason: 'invalid', message: 'Please check the highlighted fields.', errors: parsed.errors }
  const { input } = parsed
  const id = typeof fd.get('id') === 'string' && fd.get('id') ? String(fd.get('id')) : null
  const lastEdited = String(fd.get('lastEdited') ?? '')

  let result
  try {
    result = id ? await getRepo().updateItem(id, input, lastEdited) : await getRepo().createItem(input)
  } catch (err) {
    return { ok: false, reason: 'notion', message: notionMessage(err) }
  }
  if (!result.ok) return { ok: false, reason: result.reason, message: result.message }

  invalidatePlanner()
  const day = input.type === 'Commission / Collab' ? (input.end ?? input.start) : input.start
  redirect(day ? `/?date=${day}` : '/')
}

export type MoveResult = { ok: true } | { ok: false; message: string }

/**
 * Drag and drop on the timeline: put an item on another day. Only its dates change
 * (a range keeps its length); `opened` is the version the page showed, so a change
 * made in Notion meanwhile is never overwritten.
 */
export async function moveItem(id: string, day: string, opened: string): Promise<MoveResult> {
  await requireUser()
  if (!isDateString(day)) return { ok: false, message: 'That isn’t a day on the calendar.' }
  try {
    const current = await getRepo().getItem(id)
    if (!current) return { ok: false, message: 'That item no longer exists in Notion.' }
    if (current.lastEdited !== opened) return { ok: false, message: `${CONFLICT_MESSAGE}. Refresh to see the latest.` }
    const dates = movedDates(current, day)
    if (!dates) return { ok: false, message: 'This item has no date to move.' }
    const result = await getRepo().updateItem(id, { ...itemToInput(current), ...dates }, opened)
    if (!result.ok) return { ok: false, message: result.message }
  } catch (err) {
    return { ok: false, message: notionMessage(err) }
  }
  invalidatePlanner()
  return { ok: true }
}

/** Move an item to Notion's trash. */
export async function deleteItem(id: string): Promise<{ ok: false; message: string }> {
  await requireUser()
  let result
  try {
    result = await getRepo().deleteItem(id)
  } catch (err) {
    return { ok: false, message: notionMessage(err) }
  }
  if (!result.ok) return { ok: false, message: result.message }
  invalidatePlanner()
  redirect('/')
}

export async function createCollection(fd: FormData): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  await requireUser()
  const name = String(fd.get('name') ?? '').trim()
  if (!name) return { ok: false, message: 'Give the collection a name' }
  const lineRaw = String(fd.get('line') ?? '')
  const line: Line | null = isOneOf(LINES, lineRaw) ? lineRaw : null
  const season = String(fd.get('season') ?? '').trim() || null
  try {
    const r = await getRepo().createCollection({ name, line, season })
    if (!r.ok) return { ok: false, message: r.message }
    invalidatePlanner()
    return { ok: true, id: r.id }
  } catch (err) {
    return { ok: false, message: notionMessage(err) }
  }
}

/** Manual "sync now": clears the 60s cache so the next read comes straight from Notion. */
export async function refreshNow(): Promise<void> {
  await requireUser()
  invalidatePlanner()
}
