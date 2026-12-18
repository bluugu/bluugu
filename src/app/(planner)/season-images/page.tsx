import { requireUser } from '@/lib/auth/require-user'
import { getPlannerData } from '@/lib/repo'
import { filterByLines } from '@/lib/timeline'
import { todayLocal } from '@/lib/dates'
import { defaultSeason, seasonsOf } from '@/lib/collections'
import { seasonItems } from '@/lib/season-images'
import { fromSearchParams, parseViewState } from '@/lib/view-state'
import { PlannerShell } from '@/components/PlannerShell'
import { TopBar } from '@/components/TopBar'
import { SidePanel } from '@/components/SidePanel'
import { SeasonImages } from '@/components/SeasonImages'

type SP = Promise<Record<string, string | string[] | undefined>>

export default async function SeasonImagesPage({ searchParams }: { searchParams: SP }) {
  await requireUser()
  const parsed = parseViewState(fromSearchParams(await searchParams))
  const data = await getPlannerData()
  const season = parsed.season ?? defaultSeason(seasonsOf(data.collections, data.items), data.collections, data.items, todayLocal())
  const state = { ...parsed, season }
  const items = season ? filterByLines(seasonItems(season, data.collections, data.items), state.lines) : []
  return (
    <PlannerShell
      top={<TopBar timeline={false} title={season ? `Season images — ${season}` : 'Season images'} stale={data.stale} syncedAt={data.syncedAt} />}
      side={<SidePanel data={data} state={state} page="season-images" />}
    >
      <SeasonImages season={season} items={items} state={state} />
    </PlannerShell>
  )
}
