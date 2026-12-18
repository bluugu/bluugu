import { requireUser } from '@/lib/auth/require-user'
import { StripLabelProvider } from '@/components/StripLabel'

export default async function PlannerLayout({ children }: { children: React.ReactNode }) {
  await requireUser()
  return <StripLabelProvider>{children}</StripLabelProvider>
}
