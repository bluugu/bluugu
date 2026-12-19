import type { Item, ItemType, Line } from './domain'
import { addDays, compareDates, daysBetween, weekdayShort } from './dates'

export function placementDate(item: Item): string | null {
  if (item.type === 'Commission / Collab') return item.end ?? item.start
  return item.start
}

/**
 * New dates for an item dropped on `day`: the day it sits on (its due date for commissions)
 * becomes `day`, and the rest of its range shifts with it, keeping its length.
 */
export function movedDates(item: Item, day: string): { start: string; end: string | null } | null {
  const from = placementDate(item)
  if (!from || !item.start) return null
  const shift = daysBetween(from, day)
  return { start: addDays(item.start, shift), end: item.end ? addDays(item.end, shift) : null }
}

const DAY_ORDER: (ItemType | null)[] = ['Product drop', 'Website live', 'Content', 'Product dev', 'Commission / Collab', 'Event', null]

function rank(t: ItemType | null): number {
  return DAY_ORDER.indexOf(t)
}

export function groupByDay(items: Item[]): Map<string, Item[]> {
  const map = new Map<string, Item[]>()
  for (const it of items) {
    if (it.type === 'Event') continue // events are drawn as background periods
    const d = placementDate(it)
    if (!d) continue
    const list = map.get(d)
    if (list) list.push(it)
    else map.set(d, [it])
  }
  for (const list of map.values()) {
    list.sort((a, b) => rank(a.type) - rank(b.type) || a.title.localeCompare(b.title))
  }
  return map
}

export function filterByLines(items: Item[], lines: Line[] | 'all'): Item[] {
  if (lines === 'all') return items
  return items.filter((i) => i.line !== null && lines.includes(i.line))
}

export function dayWindow(anchor: string, before: number, after: number): string[] {
  const out: string[] = []
  for (let i = -before; i <= after; i++) out.push(addDays(anchor, i))
  return out
}

export function extendWindow(days: string[], side: 'past' | 'future', n: number): string[] {
  if (days.length === 0) return days
  if (side === 'past') {
    const first = days[0]
    const extra = Array.from({ length: n }, (_, i) => addDays(first, i - n))
    return [...extra, ...days]
  }
  const last = days[days.length - 1]
  return [...days, ...Array.from({ length: n }, (_, i) => addDays(last, i + 1))]
}

/** An Event item drawn as a coloured background across its days. `lane` keeps overlapping names apart. */
export interface Period {
  item: Item
  start: string
  end: string
  lane: number
}

/** Dated Event items as periods, earliest first, each in the lowest lane free on its days. */
export function periodsOf(items: Item[]): Period[] {
  const events = items
    .filter((i) => i.type === 'Event' && i.start)
    .map((i) => ({ item: i, start: i.start!, end: i.end && compareDates(i.end, i.start!) > 0 ? i.end : i.start! }))
    .sort((a, b) => compareDates(a.start, b.start) || a.item.title.localeCompare(b.item.title))
  const laneEnds: string[] = []
  return events.map((p) => {
    let lane = laneEnds.findIndex((end) => compareDates(end, p.start) < 0)
    if (lane < 0) lane = laneEnds.length
    laneEnds[lane] = p.end
    return { ...p, lane }
  })
}

export function periodsOn(periods: Period[], day: string): Period[] {
  return periods.filter((p) => compareDates(p.start, day) <= 0 && compareDates(day, p.end) <= 0)
}

/** Periods whose name is shown on `day`: their first day, or the first day on screen if they began earlier. */
export function periodsStartingOn(periods: Period[], day: string, firstShown: string): Period[] {
  return periodsOn(periods, day).filter((p) => p.start === day || (day === firstShown && compareDates(p.start, day) < 0))
}

/** Where the week view names a period: its first day, the first day shown, and every Monday it runs through (so the name stays in sight while scrolling). */
export function periodLabelsOn(periods: Period[], day: string, firstShown: string): Period[] {
  if (weekdayShort(day) === 'MON') return periodsOn(periods, day)
  return periodsStartingOn(periods, day, firstShown)
}

export function laneCount(periods: Period[]): number {
  return periods.reduce((n, p) => Math.max(n, p.lane + 1), 0)
}
