import type { Item, ItemType, Line } from './domain'
import { addDays } from './dates'

export function placementDate(item: Item): string | null {
  if (item.type === 'Commission / Collab') return item.end ?? item.start
  return item.start
}

const DAY_ORDER: (ItemType | null)[] = ['Product drop', 'Website live', 'Content', 'Product dev', 'Commission / Collab', null]

function rank(t: ItemType | null): number {
  return DAY_ORDER.indexOf(t)
}

export function groupByDay(items: Item[]): Map<string, Item[]> {
  const map = new Map<string, Item[]>()
  for (const it of items) {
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
