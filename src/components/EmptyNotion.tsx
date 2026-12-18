import { refreshNow } from '@/app/actions'
import styles from './EmptyNotion.module.css'

export function EmptyNotion() {
  return (
    <div className={styles.empty}>
      <p>Couldn&apos;t reach Notion — showing last synced data</p>
      <p className={styles.note}>There&apos;s nothing saved from an earlier sync yet.</p>
      <form action={refreshNow}><button className={styles.retry} type="submit">Retry</button></form>
    </div>
  )
}
