import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'
import { isAllowed } from '@/lib/auth/allowlist'

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  pages: { signIn: '/sign-in', error: '/sign-in' },
  session: { strategy: 'jwt' },
  trustHost: true,
  callbacks: {
    // Only allowlisted Google accounts get a session; others land on /no-access.
    signIn({ user }) {
      if (isAllowed(user.email)) return true
      return `/no-access?email=${encodeURIComponent(user.email ?? '')}`
    },
  },
})
