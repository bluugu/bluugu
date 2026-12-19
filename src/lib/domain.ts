export const LINES = ['bluugu', 'bluu', '()gu', 'INS', 'Commission & Collab'] as const
export const TYPES = ['Content', 'Product drop', 'Product dev', 'Website live', 'Commission / Collab', 'Event'] as const
export const STATUSES = ['Idea', 'In progress', 'Ready', 'Done / Live'] as const
export const STAGES = ['Brief', 'Concept', '3D / Sampling', 'Revisions', 'Final', 'Delivered'] as const

export type Line = (typeof LINES)[number]
export type ItemType = (typeof TYPES)[number]
export type Status = (typeof STATUSES)[number]
export type Stage = (typeof STAGES)[number]

export interface PlannerImage {
  pageId: string
  fileKey: string
  name: string
  src: string
}

export interface Item {
  id: string
  title: string
  line: Line | null
  type: ItemType | null
  status: Status | null
  start: string | null
  end: string | null
  collectionId: string | null
  images: PlannerImage[]
  link: string | null
  client: string | null
  stage: Stage | null
  format: string | null
  hook: string | null
  platform: string | null
  lastEdited: string
}

export interface Collection {
  id: string
  name: string
  line: Line | null
  season: string | null
  cover: PlannerImage | null
  link: string | null
}

/** Stage → percent. index ÷ 6, except Delivered which is always 100. */
export function progressFor(stage: Stage | null): number | null {
  if (stage === null) return null
  if (stage === 'Delivered') return 100
  return Math.round((STAGES.indexOf(stage) / 6) * 100)
}

/** Steps done out of 6, matching the percent: Brief 0/6 … Final 4/6, Delivered 6/6. */
export function stageStep(stage: Stage): number {
  return stage === 'Delivered' ? 6 : STAGES.indexOf(stage)
}

const TYPE_COLOURS: Record<ItemType, string> = {
  Content: '#2F6BFF',
  'Product drop': '#111111',
  'Product dev': '#E8890C',
  'Website live': '#19A463',
  'Commission / Collab': '#8A4DFF',
  Event: '#E0457B',
}

export const UNKNOWN_COLOUR = '#BDBDBD'

/** Soft background wash for an event period (the type colour at about 12%). */
export function periodTint(type: ItemType | null): string {
  return `${typeColour(type)}1F`
}

export function typeColour(type: ItemType | null): string {
  return type ? TYPE_COLOURS[type] : UNKNOWN_COLOUR
}

export function isOneOf<T extends string>(list: readonly T[], v: unknown): v is T {
  return typeof v === 'string' && (list as readonly string[]).includes(v)
}
