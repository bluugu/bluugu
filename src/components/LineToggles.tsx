import Link from 'next/link'
import { LINES, type Line } from '@/lib/domain'
import { hrefWith, type ViewState } from '@/lib/view-state'
import styles from './SidePanel.module.css'

function toggled(current: Line[] | 'all', line: Line): Line[] | 'all' {
  if (current === 'all') return [line]
  const next = current.includes(line) ? current.filter((l) => l !== line) : [...current, line]
  return next.length ? LINES.filter((l) => next.includes(l)) : 'all'
}

export function LineToggles({ state, path }: { state: ViewState; path: string }) {
  const all = state.lines === 'all'
  return (
    <div className={styles.section}>
      <div className={styles.label}>Lines</div>
      <div className={styles.toggles}>
        <Link href={hrefWith(path, { ...state, lines: 'all' })} className={`${styles.pill} ${all ? styles.pillAll : ''}`} aria-pressed={all}>All</Link>
        {LINES.map((l) => {
          const on = all || (state.lines as Line[]).includes(l)
          return (
            <Link key={l} href={hrefWith(path, { ...state, lines: toggled(state.lines, l) })} className={`${styles.pill} ${on ? styles.pillOn : ''}`} aria-pressed={!all && on}>
              {l}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
