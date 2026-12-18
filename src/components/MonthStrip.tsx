'use client'
import { useMemo } from 'react'
import Link from 'next/link'
import { typeColour, type Item } from '@/lib/domain'
import { addDays, dayOfMonth, daysInMonth, startOfMonth, weekdayLetter } from '@/lib/dates'
import { useToday } from '@/lib/use-today'
import { groupByDay } from '@/lib/timeline'
import { PlannerImage } from './PlannerImage'
import { Progress } from './Progress'
import styles from './MonthStrip.module.css'

/** The whole month on screen: narrow day columns of small thumbnails. */
export function MonthStrip({ items, month }: { items: Item[]; month: string | null }) {
  const today = useToday()
  const first = month ?? (today ? startOfMonth(today) : null)
  const byDay = useMemo(() => groupByDay(items), [items])
  if (!first) return <div className={styles.strip} />
  const days = Array.from({ length: daysInMonth(first) }, (_, i) => addDays(first, i))
  return (
    <div className={styles.strip} aria-label="Month">
      {days.map((d) => (
        <section key={d} className={`${styles.col} ${d === today ? styles.today : ''}`} data-testid={`mday-${d}`} aria-label={d}>
          <header className={styles.head}>
            <span className={styles.wd}>{weekdayLetter(d)}</span>
            <span className={styles.num}>{dayOfMonth(d)}</span>
          </header>
          <div className={styles.thumbs}>
            {(byDay.get(d) ?? []).map((i) => (
              <Link key={i.id} href={`/items/${i.id}`} className={styles.thumb} title={`${i.title}${i.type ? ` · ${i.type}` : ''}`}>
                <span className={styles.pic}><PlannerImage image={i.images[0] ?? null} alt={i.title} /></span>
                <span className={styles.strip3} style={{ background: typeColour(i.type) }} />
                {i.type === 'Commission / Collab' && <Progress stage={i.stage} compact />}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
