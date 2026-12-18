import Image from 'next/image'
import { auth, signOut } from '@/auth'
import styles from '../gate.module.css'

export default async function NoAccessPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const session = await auth()
  const email = session?.user?.email ?? (await searchParams).email ?? null
  return (
    <main className={styles.gate}>
      <Image src="/logo.jpg" alt="bluugu" width={64} height={64} />
      <h1 className={styles.title}>No access</h1>
      {email && <p className={styles.note}>{email} isn&apos;t on the list for this planner.</p>}
      <form
        action={async () => {
          'use server'
          await signOut({ redirectTo: '/sign-in' })
        }}
      >
        <button className={styles.button} type="submit">Sign out</button>
      </form>
    </main>
  )
}
