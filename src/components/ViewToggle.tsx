import Link from 'next/link'
import { DEFAULT_VIEW, hrefWith, type ViewState } from '@/lib/view-state'
import styles from './SidePanel.module.css'

function GridIcon() {
  return <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><rect x="1" y="1" width="6" height="6" rx="1.5" /><rect x="9" y="1" width="6" height="6" rx="1.5" /><rect x="1" y="9" width="6" height="6" rx="1.5" /><rect x="9" y="9" width="6" height="6" rx="1.5" /></svg>
}
function CalendarIcon() {
  return <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="1.5" y="3" width="13" height="11.5" rx="1.5" /><path d="M1.5 6.5h13M5 1.5v3M11 1.5v3" /></svg>
}

/** Bottom-left switch between the timeline and Season images. Keeps lines and season. */
export function ViewToggle({ page, state }: { page: 'timeline' | 'season-images'; state: ViewState }) {
  const keep = { ...DEFAULT_VIEW, lines: state.lines, season: state.season }
  const toSeason = page === 'timeline'
  return (
    <Link href={hrefWith(toSeason ? '/season-images' : '/', keep)} className={styles.viewToggle}>
      <span className={styles.viewIcon}>{toSeason ? <GridIcon /> : <CalendarIcon />}</span>
      {toSeason ? 'Season images' : 'Timeline'}
    </Link>
  )
}
