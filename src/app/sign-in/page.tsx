import Image from 'next/image'
import { signIn } from '@/auth'
import styles from '../gate.module.css'

export default function SignInPage() {
  return (
    <main className={styles.gate}>
      <Image src="/logo.jpg" alt="bluugu" width={64} height={64} priority />
      <h1 className={styles.title}>Planner</h1>
      <form
        action={async () => {
          'use server'
          await signIn('google', { redirectTo: '/' })
        }}
      >
        <button className={styles.button} type="submit">Continue with Google</button>
      </form>
    </main>
  )
}
