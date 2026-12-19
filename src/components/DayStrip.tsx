'use client'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Item } from '@/lib/domain'
import { monthLabel } from '@/lib/dates'
import { dayWindow, groupByDay, laneCount, periodsOf, periodsOn, periodLabelsOn } from '@/lib/timeline'
import { useToday } from '@/lib/use-today'
import { useDragScroll } from '@/lib/use-drag-scroll'
import { useItemMoves } from '@/lib/use-item-moves'
import { useZoom } from '@/lib/use-zoom'
import { DayColumn } from './DayColumn'
import { ZoomControls } from './ZoomControls'
import { MoveNotice } from './MoveNotice'
import { useStripLabel } from './StripLabel'
import styles from './DayStrip.module.css'

const COL = 164
const SPAN = 60
const EDGE = 7

/** Sideways-sliding day columns. Opens on `anchor` (or today), loads more days at either edge, drags, zooms, and moves cards by press-and-hold. */
export function DayStrip({ items: given, anchor }: { items: Item[]; anchor: string | null }) {
  const { shown: items, drop, error, clearError } = useItemMoves(given)
  const today = useToday()
  const centre = anchor ?? today
  const [extra, setExtra] = useState({ past: 0, future: 0 })
  const days = useMemo(() => (centre ? dayWindow(centre, SPAN + extra.past, SPAN + extra.future) : []), [centre, extra])
  const byDay = useMemo(() => groupByDay(items), [items])
  const periods = useMemo(() => periodsOf(items), [items])
  const lanes = laneCount(periods)
  const scroller = useRef<HTMLDivElement>(null)
  useDragScroll(scroller, { onDropItem: drop })
  const zoomState = useZoom(scroller)
  const { zoom } = zoomState
  const col = COL * zoom
  const shownZoom = useRef(zoom)
  const pendingShift = useRef(0)
  const centred = useRef(false)
  const { setLabel } = useStripLabel()

  const labelFor = (el: HTMLDivElement) => {
    if (days.length === 0) return
    const i = Math.min(days.length - 1, Math.max(0, Math.floor(el.scrollLeft / col)))
    setLabel(monthLabel(days[i]))
  }

  useLayoutEffect(() => {
    const el = scroller.current
    if (!el || days.length === 0) return
    if (!centred.current && centre) {
      // Open with the anchor day as the 4th column, as in the wireframe.
      const i = days.indexOf(centre)
      el.scrollLeft = Math.max(0, (i - 3) * col)
      centred.current = true
    } else if (shownZoom.current !== zoom) {
      // Zoomed: keep the same first day on screen.
      el.scrollLeft = (el.scrollLeft / (COL * shownZoom.current)) * col
    } else if (pendingShift.current) {
      // Days were added on the left: keep the view still.
      el.scrollLeft += pendingShift.current
      pendingShift.current = 0
    }
    shownZoom.current = zoom
    labelFor(el)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, centre, zoom])

  const onScroll = () => {
    const el = scroller.current
    if (!el) return
    labelFor(el)
    if (el.scrollLeft < EDGE * col && !pendingShift.current) {
      pendingShift.current = SPAN * col
      setExtra((e) => ({ ...e, past: e.past + SPAN }))
    } else if (el.scrollLeft + el.clientWidth > el.scrollWidth - EDGE * col) {
      setExtra((e) => ({ ...e, future: e.future + SPAN }))
    }
  }

  const slide = (dir: -1 | 1) => scroller.current?.scrollBy({ left: dir * col * 7, behavior: 'smooth' })

  return (
    <div className={styles.frame}>
      <button type="button" className={`${styles.arrow} ${styles.left}`} onClick={() => slide(-1)} aria-label="Earlier days">‹</button>
      <div ref={scroller} className={styles.strip} onScroll={onScroll} tabIndex={0} aria-label="Days">
        {days.map((d) => (
          <DayColumn
            key={d}
            day={d}
            items={byDay.get(d) ?? []}
            today={d === today}
            zoom={zoom}
            periods={periodsOn(periods, d)}
            labels={periodLabelsOn(periods, d, days[0])}
            lanes={lanes}
          />
        ))}
      </div>
      <button type="button" className={`${styles.arrow} ${styles.right}`} onClick={() => slide(1)} aria-label="Later days">›</button>
      <ZoomControls zoom={zoomState} />
      <MoveNotice message={error} onClose={clearError} />
    </div>
  )
}
