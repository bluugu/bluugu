import Link from 'next/link'
import type { Item, Status } from '@/lib/domain'
import { groupSeasonItems, seasonSummary } from '@/lib/season-images'
import { hrefWith, type ViewState } from '@/lib/view-state'
import { PlannerImage } from './PlannerImage'
import styles from './SeasonImages.module.css'

const STATUS_COLOUR: Record<Status, string> = { Idea: '#8a8a8a', 'In progress': '#E8890C', Ready: '#19A463', 'Done / Live': '#2F6BFF' }

export function SeasonImages({ season, items, state }: { season: string | null; items: Item[]; state: ViewState }) {
  const groups = groupSeasonItems(items, state.group)
  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <div>
          <h1 className={styles.title}>{season ?? 'No season yet'}</h1>
          <p className={styles.summary}>{seasonSummary(items)}</p>
        </div>
        <div className={styles.group} role="group" aria-label="Group by">
          <span>Group by</span>
          <Link href={hrefWith('/season-images', { ...state, group: 'line' })} aria-current={state.group === 'line' ? 'true' : undefined}>Line</Link>
          <Link href={hrefWith('/season-images', { ...state, group: 'date' })} aria-current={state.group === 'date' ? 'true' : undefined}>Drop date</Link>
        </div>
      </div>
      {items.length === 0 && (
        <p className={styles.empty}>No product drops or development in this season yet. Add one with “+ New item” and put it in one of the season’s collections.</p>
      )}
      {groups.map((g) => (
        <section key={g.heading} className={styles.section}>
          <h2 className={styles.sectionHead}>{g.heading}</h2>
          <div className={styles.grid}>
            {g.items.map((i) => (
              <Link key={i.id} href={`/items/${i.id}`} className={styles.tile}>
                <span className={styles.pic}><PlannerImage image={i.images[0] ?? null} alt={i.title} /></span>
                <span className={styles.caption}>
                  <span className={styles.name}>{i.title}</span>
                  {i.status && <span style={{ color: STATUS_COLOUR[i.status] }}>{i.status}</span>}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
