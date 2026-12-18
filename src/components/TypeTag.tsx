import { typeColour, type ItemType } from '@/lib/domain'
import styles from './TypeTag.module.css'

export function TypeTag({ type }: { type: ItemType | null }) {
  const colour = typeColour(type)
  return (
    <span className={styles.tag} style={{ background: `${colour}14` }}>
      <span className={styles.dot} data-testid="type-dot" style={{ backgroundColor: colour }} />
      {type ?? 'No type'}
    </span>
  )
}
