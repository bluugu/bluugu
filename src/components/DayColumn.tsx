import type { Item } from '@/lib/domain'
import { dayOfMonth, weekdayShort } from '@/lib/dates'
import { ItemCard } from './ItemCard'
import styles from './DayStrip.module.css'

export function DayColumn({ day, items, today }: { day: string; items: Item[]; today: boolean }) {
  return (
    <section className={`${styles.col} ${today ? styles.today : ''}`} data-testid={`day-${day}`} aria-label={day}>
      <header className={styles.head}>
        <span className={styles.wd}>{weekdayShort(day)}</span>
        <span className={styles.num}>{dayOfMonth(day)}</span>
        {today && <span className={styles.todayTag}>Today</span>}
      </header>
      <div className={styles.cards}>
        {items.map((i) => <ItemCard key={i.id} item={i} />)}
      </div>
    </section>
  )
}
