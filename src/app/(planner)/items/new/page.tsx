import { requireUser } from '@/lib/auth/require-user'
import { getPlannerData } from '@/lib/repo'
import { isDateString } from '@/lib/dates'
import { TopBar } from '@/components/TopBar'
import { ItemForm } from '@/components/ItemForm'
import styles from '@/components/PlannerShell.module.css'

type SP = Promise<Record<string, string | string[] | undefined>>

export default async function NewItemPage({ searchParams }: { searchParams: SP }) {
  await requireUser()
  const date = (await searchParams).date
  const data = await getPlannerData()
  return (
    <div className={styles.shell}>
      <TopBar timeline={false} title="New item" stale={data.stale} syncedAt={data.syncedAt} />
      <ItemForm collections={data.collections} initialDate={isDateString(date) ? date : null} />
    </div>
  )
}
