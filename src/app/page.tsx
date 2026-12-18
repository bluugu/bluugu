import { requireUser } from '@/lib/auth/require-user'

export default async function Home() {
  await requireUser()
  return <main>bluugu Planner</main>
}
