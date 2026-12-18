import { TYPES, typeColour } from '@/lib/domain'
import styles from './TypeLegend.module.css'

export function TypeLegend() {
  return (
    <ul className={styles.legend} aria-label="Type colours">
      {TYPES.map((t) => (
        <li key={t}><span className={styles.dot} style={{ background: typeColour(t) }} />{t}</li>
      ))}
    </ul>
  )
}
