import { requireUser } from '@/lib/auth/require-user'
import { getPlannerData } from '@/lib/repo'
import { filterByLines } from '@/lib/timeline'
import { startOfMonth } from '@/lib/dates'
import { fromSearchParams, parseViewState } from '@/lib/view-state'
import { PlannerShell } from '@/components/PlannerShell'
import { TopBar } from '@/components/TopBar'
import { TypeLegend } from '@/components/TypeLegend'
import { DayStrip } from '@/components/DayStrip'
import { MonthStrip } from '@/components/MonthStrip'
import { EmptyNotion } from '@/components/EmptyNotion'
import { SidePanel } from '@/components/SidePanel'

type SP = Promise<Record<string, string | string[] | undefined>>

export default async function TimelinePage({ searchParams }: { searchParams: SP }) {
  await requireUser()
  const state = parseViewState(fromSearchParams(await searchParams))
  const data = await getPlannerData()
  const items = filterByLines(data.items, state.lines)

  return (
    <PlannerShell
      top={<TopBar view={state.view} anchor={state.anchor} stale={data.stale} syncedAt={data.syncedAt} />}
      side={<SidePanel data={data} state={state} page="timeline" />}
    >
      <TypeLegend />
      {data.stale && data.items.length === 0 ? (
        <EmptyNotion />
      ) : state.view === 'month' ? (
        <MonthStrip items={items} month={state.anchor ? startOfMonth(state.anchor) : null} />
      ) : (
        <DayStrip key={state.anchor ?? 'today'} items={items} anchor={state.anchor} />
      )}
    </PlannerShell>
  )
}
