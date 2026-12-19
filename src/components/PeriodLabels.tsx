import Link from 'next/link'
import { typeColour } from '@/lib/domain'
import type { Period } from '@/lib/timeline'
import styles from './PeriodLabels.module.css'

const LANE = 20

/** The names of event periods, one lane each, starting on the day they're shown. */
export function PeriodLabels({ labels, lanes }: { labels: Period[]; lanes: number }) {
  return (
    <div className={styles.lanes} style={{ height: lanes * LANE }}>
      {labels.map((p) => (
        <Link key={p.item.id} href={`/items/${p.item.id}`} className={styles.label} style={{ top: p.lane * LANE, color: typeColour(p.item.type) }} title={p.item.title}>
          {p.item.title}
        </Link>
      ))}
    </div>
  )
}

/** Layered background wash for the periods covering a day. */
export function periodBackground(tints: string[]): string | undefined {
  return tints.length ? tints.map((t) => `linear-gradient(${t}, ${t})`).join(', ') : undefined
}
