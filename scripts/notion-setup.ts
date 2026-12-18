// Adds the planner's fields to the owner's "Content Plan" database, renames it "Planner",
// and creates the "Collections" database next to it.
// Dry run by default: prints exactly what would change. Writes only with --apply.
import { APPLY, BLUUGU_CONTENTS_PAGE, CONTENT_PLAN_DS, call, client, dataSourceOf, findChildDatabase, plain, table } from './lib/notion'
import { COLLECTIONS_SCHEMA, planSchemaChanges } from './lib/notion-plan'

async function main() {
  const c = client()
  const ds = (await call(() => c.dataSources.retrieve({ data_source_id: CONTENT_PLAN_DS }))) as unknown as {
    title: unknown; properties: Record<string, { type: string }>; parent: { type: string; database_id?: string }
  }
  const schema = { title: plain(ds.title), properties: ds.properties }
  const changes = planSchemaChanges(schema)

  const existingCollectionsDb = await findChildDatabase(c, BLUUGU_CONTENTS_PAGE, 'Collections')
  const rows = [
    ...(existingCollectionsDb ? [] : [{ change: 'Create database', name: 'Collections', detail: 'Under "bluugu contents": Name, Line, Season, Cover, Link (+ Items, linked to Planner)' }]),
    ...changes.map((ch) => ({
      change: ch.kind === 'addProperty' ? `Add field (${ch.type})` : ch.kind === 'renameDatabase' ? 'Rename database' : 'WARNING',
      name: ch.name,
      detail: ch.why,
    })),
  ]

  console.log(`\nPlanner database: "${schema.title}"\n`)
  if (rows.length === 0) { console.log('Nothing to change.'); return }
  table(rows)
  if (changes.some((ch) => ch.kind === 'warning')) console.log('\nThere is a warning above: nothing will be applied until it is sorted out.')
  if (!APPLY) { console.log('\nDry run only. Nothing was changed. Run again with --apply once the owner says yes.'); return }
  if (changes.some((ch) => ch.kind === 'warning')) process.exit(1)

  let collectionsDs: string
  if (existingCollectionsDb) {
    collectionsDs = await dataSourceOf(c, existingCollectionsDb)
  } else {
    const created = (await call(() => c.databases.create({
      parent: { type: 'page_id', page_id: BLUUGU_CONTENTS_PAGE },
      title: [{ type: 'text', text: { content: 'Collections' } }],
      initial_data_source: { properties: COLLECTIONS_SCHEMA as never },
    }))) as { id: string }
    collectionsDs = await dataSourceOf(c, created.id)
    console.log(`Created Collections (data source ${collectionsDs})`)
  }

  const properties: Record<string, unknown> = {}
  for (const ch of changes) {
    if (ch.kind !== 'addProperty') continue
    properties[ch.name] = JSON.parse(JSON.stringify(ch.config).replace('<Collections>', collectionsDs))
  }
  if (Object.keys(properties).length) {
    await call(() => c.dataSources.update({ data_source_id: CONTENT_PLAN_DS, properties: properties as never }))
    console.log(`Added: ${Object.keys(properties).join(', ')}`)
  }
  if (changes.some((ch) => ch.kind === 'renameDatabase') && ds.parent.database_id) {
    const title = [{ type: 'text' as const, text: { content: 'Planner' } }]
    await call(() => c.databases.update({ database_id: ds.parent.database_id!, title }))
    await call(() => c.dataSources.update({ data_source_id: CONTENT_PLAN_DS, title }))
    console.log('Renamed to "Planner"')
  }
  console.log(`\nFor the app's settings:\nNOTION_PLANNER_DS_ID=${CONTENT_PLAN_DS}\nNOTION_COLLECTIONS_DS_ID=${collectionsDs}`)
}

main().catch((err) => { console.error(err); process.exit(1) })
