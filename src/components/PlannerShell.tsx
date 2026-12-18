import type { ReactNode } from 'react'
import styles from './PlannerShell.module.css'

export function PlannerShell({ top, side, children }: { top: ReactNode; side: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.shell}>
      {top}
      <div className={styles.row}>
        {side}
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  )
}
