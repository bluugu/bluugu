import { redirect } from 'next/navigation'
import { auth } from '@/auth'
import { isAllowed } from './allowlist'

type Env = Partial<Record<string, string | undefined>>

/** Sign-in is skipped only for local fake-data runs (e2e). Never on Vercel or in production. */
export function testBypassAllowed(env: Env = process.env): boolean {
  return env.PLANNER_DATA === 'fake' && !env.VERCEL && env.NODE_ENV !== 'production'
}

/** The signed-in, allowed user, or null. For route handlers (which answer 401). */
export async function getUser(): Promise<{ email: string } | null> {
  if (testBypassAllowed()) return { email: 'test@local' }
  const session = await auth()
  const email = session?.user?.email
  return email && isAllowed(email) ? { email } : null
}

/** For pages and server actions: redirects to sign-in or /no-access. */
export async function requireUser(): Promise<{ email: string }> {
  if (testBypassAllowed()) return { email: 'test@local' }
  const session = await auth()
  const email = session?.user?.email
  if (!email) redirect('/sign-in')
  if (!isAllowed(email)) redirect('/no-access')
  return { email }
}
