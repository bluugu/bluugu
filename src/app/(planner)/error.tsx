'use client'

import { useEffect } from 'react'
import styles from '@/components/EmptyNotion.module.css'

export default function PlannerError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => { console.error('Planner page failed', error) }, [error])
  return (
    <div className={styles.empty}>
      <p>Couldn&apos;t reach Notion right now</p>
      <p className={styles.note}>Nothing was lost. Give it a moment and try again.</p>
      <button className={styles.retry} type="button" onClick={() => retry()}>Retry</button>
    </div>
  )
}
