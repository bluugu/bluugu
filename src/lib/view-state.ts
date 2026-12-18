import { LINES, isOneOf, type Line } from './domain'
import { isDateString } from './dates'

export interface ViewState {
  view: 'week' | 'month'
  lines: Line[] | 'all'
  anchor: string | null
  season: string | null
  group: 'line' | 'date'
}

export const DEFAULT_VIEW: ViewState = { view: 'week', lines: 'all', anchor: null, season: null, group: 'line' }

type ParamsLike = { get(name: string): string | null }

export function parseViewState(params: ParamsLike): ViewState {
  const view = params.get('view') === 'month' ? 'month' : 'week'
  const raw = params.get('lines')
  const picked = raw ? raw.split(',').filter((l): l is Line => isOneOf(LINES, l)) : []
  const lines = picked.length ? LINES.filter((l) => picked.includes(l)) : 'all'
  const date = params.get('date')
  const season = params.get('season')?.trim() || null
  const group = params.get('group') === 'date' ? 'date' : 'line'
  return { view, lines, anchor: isDateString(date) ? date : null, season, group }
}

export function serializeViewState(s: ViewState): string {
  const p = new URLSearchParams()
  if (s.view !== 'week') p.set('view', s.view)
  if (s.lines !== 'all' && s.lines.length) p.set('lines', s.lines.join(','))
  if (s.anchor) p.set('date', s.anchor)
  if (s.season) p.set('season', s.season)
  if (s.group !== 'line') p.set('group', s.group)
  return p.toString()
}

/** Turn a Next.js searchParams object into something parseViewState can read. */
export function fromSearchParams(sp: Record<string, string | string[] | undefined>): ParamsLike {
  return { get: (k) => { const v = sp[k]; return Array.isArray(v) ? v[0] ?? null : v ?? null } }
}

export function hrefWith(path: string, s: ViewState): string {
  const q = serializeViewState(s)
  return q ? `${path}?${q}` : path
}
