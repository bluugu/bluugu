// Fills blank Type, Line and Status on existing content-plan rows (Type = Content,
// Line = bluugu, Status from Posted). Never touches filled fields or page bodies.
// Dry run by default. Writes only with --apply.
import type { PageObjectResponse } from '@notionhq/client'
import { APPLY, CONTENT_PLAN_DS, call, client, plain, table } from './lib/notion'
import { planBackfill, type BackfillRow } from './lib/notion-plan'

type P = Record<string, { type: string; [k: string]: unknown }>

async function main() {
  const c = client()
  const rows: BackfillRow[] = []
  let cursor: string | undefined
  do {
    const res = await call(() => c.dataSources.query({ data_source_id: CONTENT_PLAN_DS, start_cursor: cursor, page_size: 100 }))
    for (const page of res.results as PageObjectResponse[]) {
      const p = page.properties as unknown as P
      const sel = (n: string) => ((p[n]?.select as { name?: string } | null)?.name ?? null)
      rows.push({ id: page.id, title: plain(p.Title?.title) || 'Untitled', Posted: p.Posted?.checkbox === true, Type: sel('Type'), Line: sel('Line'), Status: sel('Status') })
    }
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined
  } while (cursor)

  const plan = planBackfill(rows)
  console.log(`\n${rows.length} rows read, ${plan.length} to fill in.\n`)
  if (plan.length === 0) { console.log('Nothing to change.'); return }
  table(plan.map((p) => ({ title: p.title, Type: p.set.Type ?? '', Line: p.set.Line ?? '', Status: p.set.Status ?? '' })))
  if (!APPLY) { console.log('\nDry run only. Nothing was changed. Run again with --apply once the owner says yes.'); return }

  for (const p of plan) {
    const properties = Object.fromEntries(Object.entries(p.set).map(([k, v]) => [k, { select: { name: v } }]))
    await call(() => c.pages.update({ page_id: p.id, properties: properties as never }))
  }
  console.log(`\nFilled in ${plan.length} rows.`)
}

main().catch((err) => { console.error(err); process.exit(1) })
