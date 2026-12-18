import Link from 'next/link'
import { hrefWith, type ViewState } from '@/lib/view-state'
import styles from './SidePanel.module.css'

export function SeasonPicker({ seasons, current, state, path }: { seasons: string[]; current: string | null; state: ViewState; path: string }) {
  if (seasons.length === 0) return null
  return (
    <details className={styles.picker}>
      <summary aria-label="Season">{current ?? 'All'} <span aria-hidden>▾</span></summary>
      <ul>
        {seasons.map((s) => (
          <li key={s}><Link href={hrefWith(path, { ...state, season: s })} aria-current={s === current ? 'true' : undefined}>{s}</Link></li>
        ))}
      </ul>
    </details>
  )
}
