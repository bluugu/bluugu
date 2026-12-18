import Link from 'next/link'
import type { PlannerData } from '@/lib/repo'
import type { ViewState } from '@/lib/view-state'
import { todayLocal } from '@/lib/dates'
import { collectionsForSeason, defaultSeason, seasonsOf } from '@/lib/collections'
import { LineToggles } from './LineToggles'
import { SeasonPicker } from './SeasonPicker'
import { CollectionList } from './CollectionList'
import { ViewToggle } from './ViewToggle'
import styles from './SidePanel.module.css'

export function SidePanel({ data, state, page }: { data: PlannerData; state: ViewState; page: 'timeline' | 'season-images' }) {
  // Server-side "today" is only used to pick a default season and where collections jump to.
  const today = todayLocal()
  const seasons = seasonsOf(data.collections, data.items)
  const season = state.season ?? defaultSeason(seasons, data.collections, data.items, today)
  const path = page === 'timeline' ? '/' : '/season-images'
  return (
    <aside className={styles.panel}>
      <LineToggles state={state} path={path} />
      <div className={styles.collectionsHead}>
        <h2>Collections</h2>
        <SeasonPicker seasons={seasons} current={season} state={state} path={path} />
      </div>
      <div className={styles.scroll}>
        <CollectionList collections={collectionsForSeason(data.collections, season)} items={data.items} state={state} today={today} lines={state.lines} />
      </div>
      <div className={styles.foot}>
        <Link href="/items/new" className={styles.newItem}>+ New item</Link>
        <ViewToggle page={page} state={{ ...state, season }} />
      </div>
    </aside>
  )
}
