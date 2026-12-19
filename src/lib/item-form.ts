import { EVENT_COLOURS, LINES, STAGES, STATUSES, TYPES, isOneOf } from './domain'
import { isDateString } from './dates'
import type { ItemInput } from './notion/map'

export type FormResult = { ok: true; input: ItemInput } | { ok: false; errors: Record<string, string> }

function text(fd: FormData, k: string): string | null {
  const v = fd.get(k)
  const t = typeof v === 'string' ? v.trim() : ''
  return t ? t : null
}

function list(fd: FormData, k: string): string[] {
  return fd.getAll(k).filter((v): v is string => typeof v === 'string' && v.trim() !== '').map((v) => v.trim())
}

/** Read and check the item form. */
export function formToInput(fd: FormData): FormResult {
  const errors: Record<string, string> = {}
  const title = text(fd, 'title')
  if (!title) errors.title = 'Add a title'

  const rawStart = text(fd, 'start')
  const rawEnd = text(fd, 'end')
  if (rawStart && !isDateString(rawStart)) errors.start = 'Use a real date'
  if (rawEnd && !isDateString(rawEnd)) errors.end = 'Use a real date'
  if (rawEnd && !rawStart) errors.start = 'Add a start date for the range'
  if (rawStart && rawEnd && !errors.start && !errors.end && rawEnd < rawStart) errors.end = 'The end date must be on or after the start'
  if (Object.keys(errors).length) return { ok: false, errors }

  return {
    ok: true,
    input: {
      title: title!,
      line: isOneOf(LINES, text(fd, 'line')) ? (text(fd, 'line') as ItemInput['line']) : null,
      type: isOneOf(TYPES, text(fd, 'type')) ? (text(fd, 'type') as ItemInput['type']) : null,
      status: isOneOf(STATUSES, text(fd, 'status')) ? (text(fd, 'status') as ItemInput['status']) : null,
      start: rawStart,
      end: rawEnd && rawEnd !== rawStart ? rawEnd : null,
      collectionId: text(fd, 'collectionId'),
      link: text(fd, 'link'),
      client: text(fd, 'client'),
      stage: isOneOf(STAGES, text(fd, 'stage')) ? (text(fd, 'stage') as ItemInput['stage']) : null,
      format: text(fd, 'format'),
      hook: text(fd, 'hook'),
      platform: text(fd, 'platform'),
      notes: text(fd, 'notes'),
      colour: text(fd, 'type') === 'Event' && isOneOf(EVENT_COLOURS, text(fd, 'colour')) ? (text(fd, 'colour') as ItemInput['colour']) : null,
      newUploadIds: list(fd, 'newUploadIds'),
      keepImageKeys: list(fd, 'keepImageKeys'),
    },
  }
}

type Range = { start: string | null; end: string | null }

/** The commission "Due date" edits the end of Date (or the single Date when there's no range). */
export function setDueDate(state: Range, due: string): Range {
  if (!due) return { start: state.start, end: null }
  if (!state.start) return { start: due, end: null }
  if (state.start < due) return { start: state.start, end: due }
  return { start: due, end: null }
}

export function dueDateOf(state: Range): string | null {
  return state.end ?? state.start
}
