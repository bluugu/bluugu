import { LINES, type Collection, type Item } from './domain'
import { formatMonthYear } from './dates'
import { placementDate } from './timeline'

/** Product drop and Product dev items in collections of this season. */
export function seasonItems(season: string, collections: Collection[], items: Item[]): Item[] {
  const ids = new Set(collections.filter((c) => c.season === season).map((c) => c.id))
  return items.filter((i) => (i.type === 'Product drop' || i.type === 'Product dev') && i.collectionId !== null && ids.has(i.collectionId))
}

const byDateThenTitle = (a: Item, b: Item) =>
  (placementDate(a) ?? '9999').localeCompare(placementDate(b) ?? '9999') || a.title.localeCompare(b.title)

export function groupSeasonItems(items: Item[], by: 'line' | 'date'): { heading: string; items: Item[] }[] {
  const groups = new Map<string, Item[]>()
  const sorted = [...items].sort(byDateThenTitle)
  for (const i of sorted) {
    const d = placementDate(i)
    const k = by === 'line' ? (i.line ?? 'No line') : d ? d.slice(0, 7) : 'No date'
    groups.set(k, [...(groups.get(k) ?? []), i])
  }
  const keys = [...groups.keys()]
  const ordered = by === 'line'
    ? [...LINES.filter((l) => groups.has(l)), ...(groups.has('No line') ? ['No line'] : [])]
    : [...keys.filter((k) => k !== 'No date').sort(), ...(groups.has('No date') ? ['No date'] : [])]
  return ordered.map((k) => ({
    heading: by === 'date' && k !== 'No date' ? formatMonthYear(`${k}-01`) : k,
    items: groups.get(k)!,
  }))
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** "24 pieces · 5 lines · drops Dec 2026 – Mar 2027" */
export function seasonSummary(items: Item[]): string {
  const parts = [plural(items.length, 'piece')]
  const lines = new Set(items.map((i) => i.line).filter(Boolean))
  if (lines.size) parts.push(plural(lines.size, 'line'))
  const dates = items.map(placementDate).filter((d): d is string => !!d).sort()
  if (dates.length) parts.push(`drops ${formatMonthYear(dates[0])} – ${formatMonthYear(dates[dates.length - 1])}`)
  return parts.join(' · ')
}
