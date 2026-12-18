import Link from 'next/link'
import type { PlannerData } from '@/lib/repo'
import type { ViewState } from '@/lib/view-state'
import styles from './SidePanel.module.css'

// Filled out in Task 8 (line toggles, collections, view toggle).
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function SidePanel(_props: { data: PlannerData; state: ViewState; page: 'timeline' | 'season-images' }) {
  return (
    <aside className={styles.panel}>
      <div className={styles.foot}>
        <Link href="/items/new" className={styles.newItem}>+ New item</Link>
      </div>
    </aside>
  )
}
