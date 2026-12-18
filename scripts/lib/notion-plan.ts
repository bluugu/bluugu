// Pure "what would change" builders for the Notion setup, backfill and ORR import scripts.
// Nothing here talks to Notion; the scripts print these plans and apply them only with --apply.
import { LINES, STAGES, STATUSES, TYPES } from '../../src/lib/domain'

export type Schema = { title: string; properties: Record<string, { type: string }> }

export type Change =
  | { kind: 'addProperty'; name: string; type: string; config: Record<string, unknown>; why: string }
  | { kind: 'renameDatabase'; name: string; why: string }
  | { kind: 'warning'; name: string; why: string }

const options = (names: readonly string[]) => ({ options: names.map((name) => ({ name })) })

const PERCENT: Record<(typeof STAGES)[number], number> = { Brief: 0, Concept: 17, '3D / Sampling': 33, Revisions: 50, Final: 67, Delivered: 100 }

export function progressForFormula(stage: (typeof STAGES)[number]): number {
  return PERCENT[stage]
}

/** Notion formula giving the planner's percentages (blank when no stage). */
export function progressFormula(): string {
  const arms = [...STAGES].reverse().map((s) => `prop("Stage") == "${s}", ${PERCENT[s]}`).join(', ')
  return `ifs(${arms}, toNumber(""))`
}

/** Properties the planner needs on the Planner database. "Collection" is filled in with the Collections data source id at apply time. */
const PLANNER_PROPERTIES: { name: string; type: string; config: Record<string, unknown>; why: string }[] = [
  { name: 'Line', type: 'select', config: { select: options(LINES) }, why: 'Which line the item belongs to' },
  { name: 'Type', type: 'select', config: { select: options(TYPES) }, why: 'Content, drop, dev, website or commission (sets the colour)' },
  { name: 'Status', type: 'select', config: { select: options(STATUSES) }, why: 'Idea → Done / Live' },
  { name: 'Collection', type: 'relation', config: { relation: { data_source_id: '<Collections>', type: 'dual_property', dual_property: {} } }, why: 'Links the item to a collection (two-way, shows as "Items" on Collections)' },
  { name: 'Images', type: 'files', config: { files: {} }, why: 'Pictures; the first is the cover' },
  { name: 'Link', type: 'url', config: { url: {} }, why: 'Product page, post or Notion link' },
  { name: 'Client', type: 'rich_text', config: { rich_text: {} }, why: 'Commission / collab partner' },
  { name: 'Stage', type: 'select', config: { select: options(STAGES) }, why: 'Commission stage' },
  { name: 'Progress', type: 'formula', config: { formula: { expression: progressFormula() } }, why: 'Percent from Stage (same numbers as the planner)' },
]

export function planSchemaChanges(current: Schema): Change[] {
  const changes: Change[] = []
  for (const p of PLANNER_PROPERTIES) {
    const have = current.properties[p.name]
    if (!have) changes.push({ kind: 'addProperty', ...p })
    else if (have.type !== p.type) changes.push({ kind: 'warning', name: p.name, why: `"${p.name}" already exists as ${have.type}, not ${p.type}. Left as it is — please check it with me before going on.` })
  }
  if (current.title !== 'Planner') changes.push({ kind: 'renameDatabase', name: 'Planner', why: `Rename "${current.title}" to "Planner"` })
  return changes
}

export const COLLECTIONS_SCHEMA = {
  Name: { title: {} },
  Line: { select: options(LINES) },
  Season: { select: { options: [] } },
  Cover: { files: {} },
  Link: { url: {} },
} as const

export interface BackfillRow { id: string; title: string; Posted: boolean; Type: string | null; Line: string | null; Status: string | null }
export interface BackfillChange { id: string; title: string; set: { Type?: 'Content'; Line?: 'bluugu'; Status?: 'Done / Live' | 'Idea' } }

/** Existing content-plan rows: fill only blank Type, Line and Status. Status comes from Posted. */
export function planBackfill(rows: BackfillRow[]): BackfillChange[] {
  const out: BackfillChange[] = []
  for (const r of rows) {
    const set: BackfillChange['set'] = {}
    if (!r.Type) set.Type = 'Content'
    if (!r.Line) set.Line = 'bluugu'
    if (!r.Status) set.Status = r.Posted ? 'Done / Live' : 'Idea'
    if (Object.keys(set).length) out.push({ id: r.id, title: r.title, set })
  }
  return out
}
