'use client'
import { useEffect, useState, useTransition } from 'react'
import { refreshNow } from '@/app/actions'
import styles from './TopBar.module.css'

function minutesSince(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60_000))
}

export function SyncIndicator({ syncedAt, stale }: { syncedAt?: string; stale?: boolean }) {
  const [, tick] = useState(0)
  const [pending, start] = useTransition()
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000)
    return () => clearInterval(t)
  }, [])
  const text = stale
    ? "Couldn't reach Notion — showing last synced data"
    : syncedAt ? `Synced with Notion · ${minutesSince(syncedAt)}m ago` : 'Synced with Notion'
  return (
    <div className={styles.sync}>
      <span className={styles.syncDot} style={{ background: stale ? '#E8890C' : '#19A463' }} />
      <span>{text}</span>
      <button type="button" className={styles.refresh} onClick={() => start(() => refreshNow())} disabled={pending} aria-label="Sync with Notion now" title="Sync now">
        <span className={pending ? styles.spin : undefined}>↻</span>
      </button>
    </div>
  )
}
