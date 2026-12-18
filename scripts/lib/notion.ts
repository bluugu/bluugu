// Shared bits for the owner-run Notion scripts (run with: npx tsx scripts/<name>.ts [--apply]).
import { Client } from '@notionhq/client'
import { withRetry } from '../../src/lib/notion/retry'

/** The owner's existing "Content Plan" data source (becomes "Planner") and its parent page "bluugu contents". */
export const CONTENT_PLAN_DS = process.env.NOTION_PLANNER_DS_ID || '69e76aa6-3ca4-4b25-9979-23477bbf0d9f'
export const BLUUGU_CONTENTS_PAGE = '3c73fcd95e9f817bbb9ada69bdd54aac'
export const ORR_PAGE = '4243fcd95e9f817a802ac956fca5afe6'

export const APPLY = process.argv.includes('--apply')

export function client(): Client {
  // In the cloud session the token is added by the network proxy; locally it comes from NOTION_TOKEN.
  return new Client({ auth: process.env.NOTION_TOKEN || 'set-by-proxy', retry: false })
}

export const call = <T>(fn: () => Promise<T>) => withRetry(fn)

export function plain(rich: unknown): string {
  return Array.isArray(rich) ? rich.map((r: { plain_text?: string }) => r.plain_text ?? '').join('') : ''
}

export function table(rows: Record<string, string>[]): void {
  if (rows.length === 0) return
  const cols = Object.keys(rows[0])
  const width = cols.map((c) => Math.min(60, Math.max(c.length, ...rows.map((r) => (r[c] ?? '').length))))
  const line = (vals: string[]) => vals.map((v, i) => v.slice(0, width[i]).padEnd(width[i])).join('  ')
  console.log(line(cols))
  console.log(width.map((w) => '-'.repeat(w)).join('  '))
  for (const r of rows) console.log(line(cols.map((c) => r[c] ?? '')))
}

/** Find a child database by title directly under a page. */
export async function findChildDatabase(c: Client, pageId: string, title: string): Promise<string | null> {
  let cursor: string | undefined
  do {
    const res = await call(() => c.blocks.children.list({ block_id: pageId, start_cursor: cursor, page_size: 100 }))
    for (const b of res.results as { type?: string; id: string; child_database?: { title: string } }[]) {
      if (b.type === 'child_database' && b.child_database?.title === title) return b.id
    }
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined
  } while (cursor)
  return null
}

export async function dataSourceOf(c: Client, databaseId: string): Promise<string> {
  const db = (await call(() => c.databases.retrieve({ database_id: databaseId }))) as { data_sources?: { id: string }[] }
  const id = db.data_sources?.[0]?.id
  if (!id) throw new Error(`Database ${databaseId} has no data source`)
  return id
}
