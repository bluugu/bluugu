'use client'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Item } from '@/lib/domain'
import { monthLabel } from '@/lib/dates'
import { dayWindow, groupByDay } from '@/lib/timeline'
import { useToday } from '@/lib/use-today'
import { DayColumn } from './DayColumn'
import { useStripLabel } from './StripLabel'
import styles from './DayStrip.module.css'

const COL = 164
const SPAN = 60
const EDGE = 7

/** Sideways-sliding day columns. Opens on `anchor` (or today) and loads more days at either edge. */
export function DayStrip({ items, anchor }: { items: Item[]; anchor: string | null }) {
  const today = useToday()
  const centre = anchor ?? today
  const [extra, setExtra] = useState({ past: 0, future: 0 })
  const days = useMemo(() => (centre ? dayWindow(centre, SPAN + extra.past, SPAN + extra.future) : []), [centre, extra])
  const byDay = useMemo(() => groupByDay(items), [items])
  const scroller = useRef<HTMLDivElement>(null)
  const pendingShift = useRef(0)
  const centred = useRef(false)
  const { setLabel } = useStripLabel()

  const labelFor = (el: HTMLDivElement) => {
    if (days.length === 0) return
    const i = Math.min(days.length - 1, Math.max(0, Math.floor(el.scrollLeft / COL)))
    setLabel(monthLabel(days[i]))
  }

  useLayoutEffect(() => {
    const el = scroller.current
    if (!el || days.length === 0) return
    if (!centred.current && centre) {
      // Open with the anchor day as the 4th column, as in the wireframe.
      const i = days.indexOf(centre)
      el.scrollLeft = Math.max(0, (i - 3) * COL)
      centred.current = true
    } else if (pendingShift.current) {
      // Days were added on the left: keep the view still.
      el.scrollLeft += pendingShift.current
      pendingShift.current = 0
    }
    labelFor(el)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, centre])

  const onScroll = () => {
    const el = scroller.current
    if (!el) return
    labelFor(el)
    if (el.scrollLeft < EDGE * COL && !pendingShift.current) {
      pendingShift.current = SPAN * COL
      setExtra((e) => ({ ...e, past: e.past + SPAN }))
    } else if (el.scrollLeft + el.clientWidth > el.scrollWidth - EDGE * COL) {
      setExtra((e) => ({ ...e, future: e.future + SPAN }))
    }
  }

  const slide = (dir: -1 | 1) => scroller.current?.scrollBy({ left: dir * COL * 7, behavior: 'smooth' })

  return (
    <div className={styles.frame}>
      <button type="button" className={`${styles.arrow} ${styles.left}`} onClick={() => slide(-1)} aria-label="Earlier days">‹</button>
      <div ref={scroller} className={styles.strip} onScroll={onScroll} tabIndex={0} aria-label="Days">
        {days.map((d) => <DayColumn key={d} day={d} items={byDay.get(d) ?? []} today={d === today} />)}
      </div>
      <button type="button" className={`${styles.arrow} ${styles.right}`} onClick={() => slide(1)} aria-label="Later days">›</button>
    </div>
  )
}
