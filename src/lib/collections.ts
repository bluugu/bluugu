import type { Collection, Item } from './domain'
import { placementDate } from './timeline'

function itemsOf(c: Collection, items: Item[]): Item[] {
  return items.filter((i) => i.collectionId === c.id)
}

function earliest(dates: (string | null)[]): string | null {
  const d = dates.filter((x): x is string => !!x).sort()
  return d[0] ?? null
}

/** Earliest Content, Website live and Product drop dates among a collection's items. */
export function keyDates(c: Collection, items: Item[]): { content: string | null; web: string | null; drop: string | null } {
  const mine = itemsOf(c, items)
  const of = (t: Item['type']) => earliest(mine.filter((i) => i.type === t).map((i) => i.start))
  return { content: of('Content'), web: of('Website live'), drop: of('Product drop') }
}

function seasonSpan(season: string, collections: Collection[], items: Item[]): { from: string; to: string } | null {
  const ids = new Set(collections.filter((c) => c.season === season).map((c) => c.id))
  const dates = items.filter((i) => i.collectionId && ids.has(i.collectionId))
    .flatMap((i) => [i.start, i.end]).filter((d): d is string => !!d).sort()
  return dates.length ? { from: dates[0], to: dates[dates.length - 1] } : null
}

/** Seasons in use, ordered by their earliest item date (seasons with no dated items last). */
export function seasonsOf(collections: Collection[], items: Item[]): string[] {
  const names = [...new Set(collections.map((c) => c.season).filter((s): s is string => !!s))]
  const start = (s: string) => seasonSpan(s, collections, items)?.from ?? '9999-12-31'
  return names.sort((a, b) => start(a).localeCompare(start(b)) || a.localeCompare(b))
}

/** The season running today, else the next upcoming one, else the last. */
export function defaultSeason(seasons: string[], collections: Collection[], items: Item[], today: string): string | null {
  if (seasons.length === 0) return null
  const spans = seasons.map((s) => ({ s, span: seasonSpan(s, collections, items) }))
  const now = spans.find(({ span }) => span && span.from <= today && today <= span.to)
  if (now) return now.s
  const next = spans.filter(({ span }) => span && span.from > today).sort((a, b) => a.span!.from.localeCompare(b.span!.from))[0]
  return next?.s ?? seasons[seasons.length - 1]
}

/** Where clicking a collection slides the strip: its earliest date on/after today, else its latest. */
export function nextDateFor(c: Collection, items: Item[], today: string): string | null {
  const dates = itemsOf(c, items).map(placementDate).filter((d): d is string => !!d).sort()
  return dates.find((d) => d >= today) ?? dates[dates.length - 1] ?? null
}

/** Collections in a season; season-less ones show under every season. */
export function collectionsForSeason(collections: Collection[], season: string | null): Collection[] {
  if (!season) return collections
  return collections.filter((c) => c.season === season || !c.season)
}

/** Commission / Collab items not in any collection (listed on their own in the panel). */
export function looseCommissions(items: Item[]): Item[] {
  return items.filter((i) => i.type === 'Commission / Collab' && !i.collectionId)
}

/** The furthest-along commission stage in a collection, for its progress bar. */
export function furthestCommission(c: Collection, items: Item[]): Item | null {
  const withStage = itemsOf(c, items).filter((i) => i.type === 'Commission / Collab' && i.stage)
  const order = ['Brief', 'Concept', '3D / Sampling', 'Revisions', 'Final', 'Delivered']
  return withStage.sort((a, b) => order.indexOf(b.stage!) - order.indexOf(a.stage!))[0] ?? null
}
