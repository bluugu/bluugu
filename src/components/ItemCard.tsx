import Link from 'next/link'
import type { Item } from '@/lib/domain'
import { formatShort } from '@/lib/dates'
import { PlannerImage } from './PlannerImage'
import { TypeTag } from './TypeTag'
import { Progress } from './Progress'
import styles from './ItemCard.module.css'

export function ItemCard({ item }: { item: Item }) {
  const isCommission = item.type === 'Commission / Collab'
  const sub = isCommission ? (item.client ?? item.line) : item.line
  const showRange = !isCommission && item.start && item.end && item.end !== item.start
  return (
    <Link href={`/items/${item.id}`} className={styles.card} title={item.title} draggable={false} data-item-id={item.id}>
      {item.images[0] && (
        <div className={styles.image}>
          <PlannerImage image={item.images[0]} alt={item.title} />
        </div>
      )}
      <div className={`${styles.body} ${item.images[0] ? '' : styles.textOnly}`}>
        <TypeTag type={item.type} />
        <div className={styles.title}>{item.title}</div>
        {sub && <div className={styles.sub}>{sub}</div>}
        {showRange && <div className={styles.range}>{`→ ${formatShort(item.end!)}`}</div>}
        {isCommission && <Progress stage={item.stage} />}
      </div>
    </Link>
  )
}
