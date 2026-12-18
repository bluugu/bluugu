'use client'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { addDays, addMonths, monthLabel, startOfMonth, todayLocal } from '@/lib/dates'
import { hrefWith, parseViewState } from '@/lib/view-state'
import { useToday } from '@/lib/use-today'
import { useStripLabel } from './StripLabel'
import { SyncIndicator } from './SyncIndicator'
import styles from './TopBar.module.css'

interface Props {
  view?: 'week' | 'month'
  anchor?: string | null
  label?: string
  stale?: boolean
  syncedAt?: string
  /** Show month nav and the Week / Month switch (timeline only). */
  timeline?: boolean
  /** Centred page title when not on the timeline. */
  title?: string
}

export function TopBar({ view = 'week', anchor = null, label, stale, syncedAt, timeline = true, title }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const state = parseViewState(params)
  const strip = useStripLabel()
  const today = useToday()

  const base = anchor ?? today
  const shown = view === 'month'
    ? (base ? monthLabel(base) : label)
    : (strip.label ?? label ?? (base ? monthLabel(base) : ''))

  const move = (dir: -1 | 1) => {
    const from = anchor ?? todayLocal()
    const next = view === 'month' ? addMonths(startOfMonth(from), dir) : addDays(from, dir * 7)
    router.push(hrefWith(pathname, { ...state, anchor: next }))
  }

  return (
    <header className={styles.bar}>
      <Link href={hrefWith('/', { ...state, anchor: null })} className={styles.logo} aria-label="Planner home">
        <Image src="/logo.jpg" alt="bluugu" width={48} height={48} priority />
      </Link>
      {!timeline && <div className={styles.pageTitle}>{title}</div>}
      {timeline && (
        <nav className={styles.centre} aria-label="Dates">
          <button type="button" className={styles.chev} onClick={() => move(-1)} aria-label={view === 'month' ? 'Previous month' : 'Previous week'}>‹</button>
          <span className={styles.month}>{shown}</span>
          <button type="button" className={styles.chev} onClick={() => move(1)} aria-label={view === 'month' ? 'Next month' : 'Next week'}>›</button>
          <Link className={styles.today} href={hrefWith(pathname, { ...state, anchor: null })}>Today</Link>
        </nav>
      )}
      <div className={styles.right}>
        {timeline && (
          <div className={styles.switch} role="group" aria-label="View">
            <Link href={hrefWith(pathname, { ...state, view: 'week', anchor: null })} aria-current={view === 'week' ? 'true' : undefined}>Week</Link>
            <Link href={hrefWith(pathname, { ...state, view: 'month', anchor: null })} aria-current={view === 'month' ? 'true' : undefined}>Month</Link>
          </div>
        )}
        <SyncIndicator syncedAt={syncedAt} stale={stale} />
      </div>
    </header>
  )
}
