'use client'
import { useMemo, useRef, type CSSProperties } from 'react'
import Link from 'next/link'
import { periodTint, typeColour, type Item } from '@/lib/domain'
import { addDays, dayOfMonth, daysInMonth, startOfMonth, weekdayLetter } from '@/lib/dates'
import { useToday } from '@/lib/use-today'
import { useDragScroll } from '@/lib/use-drag-scroll'
import { useItemMoves } from '@/lib/use-item-moves'
import { useZoom } from '@/lib/use-zoom'
import { groupByDay, laneCount, periodsOf, periodsOn, periodsStartingOn } from '@/lib/timeline'
import { PlannerImage } from './PlannerImage'
import { Progress } from './Progress'
import { PeriodLabels, periodBackground } from './PeriodLabels'
import { ZoomControls } from './ZoomControls'
import { MoveNotice } from './MoveNotice'
import styles from './MonthStrip.module.css'

/** The whole month on screen: narrow day columns of small thumbnails (or text tiles), with event periods tinted. */
export function MonthStrip({ items: given, month }: { items: Item[]; month: string | null }) {
  const { shown: items, drop, error, clearError } = useItemMoves(given)
  const today = useToday()
  const first = month ?? (today ? startOfMonth(today) : null)
  const byDay = useMemo(() => groupByDay(items), [items])
  const periods = useMemo(() => periodsOf(items), [items])
  const lanes = laneCount(periods)
  const scroller = useRef<HTMLDivElement>(null)
  useDragScroll(scroller, { onDropItem: drop })
  const zoomState = useZoom(scroller)
  const days = first ? Array.from({ length: daysInMonth(first) }, (_, i) => addDays(first, i)) : []
  return (
    <div className={styles.frame}>
      <div ref={scroller} className={styles.strip} aria-label="Month">
        {days.map((d) => {
          const covering = periodsOn(periods, d)
          const style: CSSProperties = { zoom: zoomState.zoom, backgroundImage: periodBackground(covering.map((p) => periodTint(p.item.type))) }
          return (
            <section key={d} className={`${styles.col} ${d === today ? styles.today : ''}`} style={style} data-testid={`mday-${d}`} data-day={d} data-periods={covering.length || undefined} aria-label={d}>
              <header className={styles.head}>
                <span className={styles.wd}>{weekdayLetter(d)}</span>
                <span className={styles.num}>{dayOfMonth(d)}</span>
              </header>
              {lanes > 0 && <PeriodLabels labels={periodsStartingOn(periods, d, days[0])} lanes={lanes} />}
              <div className={styles.thumbs} data-scroll-y>
                {(byDay.get(d) ?? []).map((i) => (
                  <Link key={i.id} href={`/items/${i.id}`} className={styles.thumb} title={`${i.title}${i.type ? ` · ${i.type}` : ''}`} draggable={false} data-item-id={i.id}>
                    {i.images[0]
                      ? <span className={styles.pic}><PlannerImage image={i.images[0]} alt={i.title} /></span>
                      : <span className={styles.text}>{i.title}</span>}
                    <span className={styles.strip3} style={{ background: typeColour(i.type) }} />
                    {i.type === 'Commission / Collab' && <Progress stage={i.stage} compact />}
                  </Link>
                ))}
              </div>
            </section>
          )
        })}
      </div>
      <ZoomControls zoom={zoomState} />
      <MoveNotice message={error} onClose={clearError} />
    </div>
  )
}
