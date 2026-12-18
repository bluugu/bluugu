// Plans the import of the ORR × bluugu schedule into the Planner (pure; no Notion calls).
import { addDays } from '../../src/lib/dates'
import type { ItemType } from '../../src/lib/domain'
import { emptyInput, type ItemInput } from '../../src/lib/notion/map'

export const ORR_TITLE = 'ORR × bluugu — Disney / Mickey'
export const ORR_PAGE_URL = 'https://www.notion.so/4243fcd95e9f817a802ac956fca5afe6'

const MONTHS: Record<string, number> = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 }

// Types per milestone, exactly as agreed in the design notes.
const TYPE_BY_TITLE: Record<string, ItemType> = {
  'Direction locked · cadence set · blockers owned': 'Commission / Collab',
  'Design & visuals locked': 'Product dev',
  '3D modelling · Disney concept submitted': 'Product dev',
  'Prototype printed · sample to Korea': 'Product dev',
  'China development — Lucius + Kior on site': 'Product dev',
  'Final sample complete': 'Product dev',
  'Pre-production sample to Disney': 'Commission / Collab',
  'Approval · production input': 'Commission / Collab',
  'Production complete and shipped — hard deadline': 'Product dev',
  'Chinese New Year — 2 week shutdown': 'Commission / Collab',
  Launch: 'Product drop',
}

/** Year rule: Nov/Dec → 2026, Jan–Mar → 2027. */
function ymd(day: number, mon: string): string | null {
  const m = MONTHS[mon]
  if (!m || day < 1 || day > 31) return null
  const y = m >= 11 ? 2026 : m <= 3 ? 2027 : null
  return y ? `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}` : null
}

/** Turn the schedule's loose dates into a start (and end). */
export function parseScheduleDate(raw: string, milestone: string): { start: string; end: string | null } | null {
  const s = raw.replace(/\\/g, '').replace(/^~/, '').trim()
  let m: RegExpMatchArray | null
  let out: { start: string; end: string | null } | null = null
  if ((m = s.match(/^(?:[A-Z][a-z]{2} )?(\d{1,2}) ([A-Z][a-z]{2})$/))) {
    const d = ymd(Number(m[1]), m[2]); out = d ? { start: d, end: null } : null
  } else if ((m = s.match(/^w\/c (\d{1,2}) ([A-Z][a-z]{2})$/))) {
    const d = ymd(Number(m[1]), m[2]); out = d ? { start: d, end: addDays(d, 4) } : null
  } else if ((m = s.match(/^(\d{1,2})[–-](\d{1,2}) ([A-Z][a-z]{2})$/))) {
    const a = ymd(Number(m[1]), m[3]); const b = ymd(Number(m[2]), m[3]); out = a && b ? { start: a, end: b } : null
  } else if ((m = s.match(/^(Early|Mid|Late) ([A-Z][a-z]{2})$/))) {
    const d = ymd({ Early: 5, Mid: 15, Late: 28 }[m[1] as 'Early' | 'Mid' | 'Late'], m[2]); out = d ? { start: d, end: null } : null
  } else if ((m = s.match(/^([A-Z][a-z]{2}) wk (\d)$/))) {
    // Week n of the month: Monday to Friday of the n-th week starting on a Monday.
    const first = ymd(1, m[1])
    if (first) {
      let mon = first
      while (new Date(`${mon}T00:00:00Z`).getUTCDay() !== 1) mon = addDays(mon, 1)
      const start = addDays(mon, (Number(m[2]) - 1) * 7)
      out = { start, end: addDays(start, 4) }
    }
  }
  const weeks = milestone.match(/(\d+) week/)
  if (out && weeks && !out.end) out.end = addDays(out.start, Number(weeks[1]) * 7)
  return out
}

export interface Existing { collections: { id: string; name: string }[]; items: { title: string; collectionId: string | null }[] }
export interface OrrPlan {
  collection: { name: string; line: 'Commission & Collab'; season: 'SS27'; cover: { url: string; name: string } | null; link: string; exists: boolean; id: string | null }
  items: ItemInput[]
  overallImages: { url: string; name: string }[]
  unmapped: string[]
}

export function planOrrImport(
  scheduleRows: { date: string; milestone: string; owner: string }[],
  images: { url: string; name: string }[],
  existing: Existing,
): OrrPlan {
  const col = existing.collections.find((c) => c.name === ORR_TITLE) ?? null
  const already = new Set(existing.items.filter((i) => col && i.collectionId === col.id).map((i) => i.title))
  const unmapped: string[] = []
  const milestones: ItemInput[] = []
  for (const r of scheduleRows) {
    const title = r.milestone.trim()
    const when = parseScheduleDate(r.date, title)
    if (!when) { unmapped.push(`${r.date} — ${title}`); continue }
    const owner = r.owner.trim()
    milestones.push({
      ...emptyInput(), title, type: TYPE_BY_TITLE[title] ?? 'Commission / Collab', line: 'Commission & Collab',
      start: when.start, end: when.end, notes: owner && owner !== '—' ? `Owner: ${owner}` : null,
    })
  }
  const overall: ItemInput = {
    ...emptyInput(), title: ORR_TITLE, type: 'Commission / Collab', line: 'Commission & Collab', client: 'ORR',
    start: '2026-11-27', end: '2027-03-12', stage: '3D / Sampling', link: ORR_PAGE_URL,
  }
  return {
    collection: { name: ORR_TITLE, line: 'Commission & Collab', season: 'SS27', cover: images[0] ?? null, link: ORR_PAGE_URL, exists: !!col, id: col?.id ?? null },
    items: [overall, ...milestones].filter((i) => !already.has(i.title)),
    overallImages: images,
    unmapped,
  }
}
