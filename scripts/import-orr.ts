// Imports the ORR × bluugu schedule into the Planner: one collection, one overall item
// and the 11 milestones. Reads the ORR page but never edits it.
// Dry run by default. Writes only with --apply.
import type { Client } from '@notionhq/client'
import { NotionRepo } from '../src/lib/repo/notion-repo'
import { pageToCollection, pageToItem } from '../src/lib/notion/map'
import type { PageObjectResponse } from '@notionhq/client'
import { APPLY, CONTENT_PLAN_DS, ORR_PAGE, call, client, plain, table } from './lib/notion'
import { planOrrImport } from './lib/orr'

const COLLECTIONS_DS = process.env.NOTION_COLLECTIONS_DS_ID ?? ''

type Block = { id: string; type: string; has_children?: boolean; [k: string]: unknown }

async function children(c: Client, id: string): Promise<Block[]> {
  const out: Block[] = []
  let cursor: string | undefined
  do {
    const res = await call(() => c.blocks.children.list({ block_id: id, start_cursor: cursor, page_size: 100 }))
    out.push(...(res.results as Block[]))
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined
  } while (cursor)
  return out
}

async function queryAll(c: Client, ds: string): Promise<PageObjectResponse[]> {
  const out: PageObjectResponse[] = []
  let cursor: string | undefined
  do {
    const res = await call(() => c.dataSources.query({ data_source_id: ds, start_cursor: cursor, page_size: 100 }))
    out.push(...(res.results as PageObjectResponse[]))
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined
  } while (cursor)
  return out
}

async function main() {
  if (!COLLECTIONS_DS) throw new Error('Set NOTION_COLLECTIONS_DS_ID (printed by notion-setup) first.')
  const c = client()
  const blocks = await children(c, ORR_PAGE)

  // Reference images, in page order.
  const images = blocks.filter((b) => b.type === 'image').map((b, i) => {
    const img = b.image as { type: string; file?: { url: string }; external?: { url: string } }
    const url = img.type === 'file' ? img.file!.url : img.external!.url
    return { url, name: decodeURIComponent(url.split('?')[0].split('/').pop() ?? `orr-${i + 1}.jpeg`) }
  })

  // The schedule table: the one whose header row is Date | Milestone | Owner.
  const rows: { date: string; milestone: string; owner: string }[] = []
  for (const t of blocks.filter((b) => b.type === 'table')) {
    const cells = (await children(c, t.id)).map((r) => ((r.table_row as { cells: unknown[][] }).cells.map((cell) => plain(cell).trim())))
    if (cells[0]?.join('|') !== 'Date|Milestone|Owner') continue
    for (const [date, milestone, owner] of cells.slice(1)) rows.push({ date, milestone, owner })
  }
  if (rows.length === 0) throw new Error("Couldn't find the Schedule table on the ORR page.")

  const collections = (await queryAll(c, COLLECTIONS_DS)).map(pageToCollection)
  const items = (await queryAll(c, CONTENT_PLAN_DS)).map(pageToItem)
  const plan = planOrrImport(rows, images, { collections, items })

  console.log(`\nORR page: ${rows.length} schedule rows, ${images.length} reference images.\n`)
  console.log(plan.collection.exists ? `Collection "${plan.collection.name}" already exists.` : `New collection: "${plan.collection.name}" · ${plan.collection.line} · ${plan.collection.season} · cover ${plan.collection.cover?.name ?? 'none'}`)
  if (plan.items.length) {
    console.log('')
    table(plan.items.map((i) => ({ title: i.title, type: i.type ?? '', start: i.start ?? '', end: i.end ?? '', note: i.notes ?? (i.stage ? `Stage ${i.stage}, ${images.length} images` : '') })))
  } else console.log('No new items: everything is already in the Planner.')
  if (plan.unmapped.length) console.log(`\nCouldn't place these rows (left out): ${plan.unmapped.join('; ')}`)
  if (!APPLY) { console.log('\nDry run only. Nothing was changed. Run again with --apply once the owner says yes.'); return }

  const repo = new NotionRepo(c, { plannerDs: CONTENT_PLAN_DS, collectionsDs: COLLECTIONS_DS })
  let collectionId = plan.collection.id
  if (!collectionId) {
    const coverId = plan.collection.cover ? await repo.importUrl(plan.collection.cover.url, plan.collection.cover.name) : null
    const created = await call(() => c.pages.create({
      parent: { type: 'data_source_id', data_source_id: COLLECTIONS_DS },
      properties: {
        Name: { title: [{ text: { content: plan.collection.name } }] },
        Line: { select: { name: plan.collection.line } },
        Season: { select: { name: plan.collection.season } },
        Link: { url: plan.collection.link },
        ...(coverId ? { Cover: { files: [{ type: 'file_upload', file_upload: { id: coverId } }] } } : {}),
      } as never,
    }))
    collectionId = created.id
    console.log('Created the collection.')
  }
  for (const item of plan.items) {
    const newUploadIds = item.stage ? await Promise.all(plan.overallImages.map((im) => repo.importUrl(im.url, im.name))) : []
    const r = await repo.createItem({ ...item, collectionId, newUploadIds })
    if (!r.ok) throw new Error(`Stopped at "${item.title}": ${r.message}`)
    console.log(`Added: ${item.title}`)
  }
  console.log('\nDone. The ORR page itself was not changed.')
}

main().catch((err) => { console.error(err); process.exit(1) })
