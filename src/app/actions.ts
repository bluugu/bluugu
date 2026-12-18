'use server'
import { requireUser } from '@/lib/auth/require-user'
import { invalidatePlanner } from '@/lib/repo'

/** Manual "sync now": clears the 60s cache so the next read comes straight from Notion. */
export async function refreshNow(): Promise<void> {
  await requireUser()
  invalidatePlanner()
}
