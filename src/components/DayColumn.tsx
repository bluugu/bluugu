import type { CSSProperties } from 'react'
import { periodTint, type Item } from '@/lib/domain'
import { dayOfMonth, weekdayShort } from '@/lib/dates'
import type { Period } from '@/lib/timeline'
import { ItemCard } from './ItemCard'
import { PeriodLabels, periodBackground } from './PeriodLabels'
import styles from './DayStrip.module.css'

export function DayColumn({ day, items, today, zoom = 1, periods = [], labels = [], lanes = 0 }: {
  day: string
  items: Item[]
  today: boolean
  zoom?: number
  /** Event periods covering this day (tinted background). */
  periods?: Period[]
  /** Periods whose name is shown in this column. */
  labels?: Period[]
  /** Lanes reserved for period names across the whole strip. */
  lanes?: number
}) {
  const style: CSSProperties = { zoom, backgroundImage: periodBackground(periods.map((p) => periodTint(p.item.type))) }
  return (
    <section
      className={`${styles.col} ${today ? styles.today : ''}`}
      style={style}
      data-testid={`day-${day}`}
      data-day={day}
      data-periods={periods.length || undefined}
      aria-label={day}
    >
      <header className={styles.head}>
        <span className={styles.wd}>{weekdayShort(day)}</span>
        <span className={styles.num}>{dayOfMonth(day)}</span>
        {today && <span className={styles.todayTag}>Today</span>}
      </header>
      {lanes > 0 && <PeriodLabels labels={labels} lanes={lanes} />}
      <div className={styles.cards} data-scroll-y>
        {items.map((i) => <ItemCard key={i.id} item={i} />)}
      </div>
    </section>
  )
}
