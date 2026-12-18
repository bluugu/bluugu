import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth/require-user'
import { getItemForEdit, getPlannerData } from '@/lib/repo'
import { TopBar } from '@/components/TopBar'
import { ItemForm } from '@/components/ItemForm'
import { EmptyNotion } from '@/components/EmptyNotion'
import styles from '@/components/PlannerShell.module.css'

export default async function EditItemPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser()
  const { id } = await params
  if (!/^[A-Za-z0-9-]{1,64}$/.test(id)) notFound()
  // Read the item fresh (not from the cache) so its last-edited time is current for the conflict check.
  const [read, data] = await Promise.all([getItemForEdit(id), getPlannerData()])
  if (read.status === 'missing') notFound()
  return (
    <div className={styles.shell}>
      <TopBar timeline={false} title="Edit item" stale={data.stale || read.status === 'unreachable'} syncedAt={data.syncedAt} />
      {read.status === 'ok'
        ? <ItemForm key={read.item.lastEdited} collections={data.collections} item={read.item} />
        : <EmptyNotion note="This item can't be opened until Notion is back." />}
    </div>
  )
}
