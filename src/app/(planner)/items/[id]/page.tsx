import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/require-user'
import { getPlannerData, getRepo } from '@/lib/repo'
import { TopBar } from '@/components/TopBar'
import { ItemForm } from '@/components/ItemForm'
import styles from '@/components/PlannerShell.module.css'

export default async function EditItemPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser()
  const { id } = await params
  if (!/^[A-Za-z0-9-]{1,64}$/.test(id)) notFound()
  // Read the item fresh (not from the cache) so its last-edited time is current for the conflict check.
  const [item, data] = await Promise.all([getRepo().getItem(id), getPlannerData()])
  if (!item) notFound()
  return (
    <div className={styles.shell}>
      <TopBar timeline={false} title="Edit item" stale={data.stale} syncedAt={data.syncedAt} />
      <ItemForm key={item.lastEdited} collections={data.collections} item={item} />
    </div>
  )
}
