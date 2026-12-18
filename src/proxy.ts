import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { testBypassAllowed } from '@/lib/auth/require-user'

// First line of defence: signed-out visitors are sent to sign in.
// Every page, route and action still checks the session itself (requireUser / getUser).
export default auth((req) => {
  if (req.auth || testBypassAllowed()) return NextResponse.next()
  const url = new URL('/sign-in', req.nextUrl.origin)
  return NextResponse.redirect(url)
})

export const config = {
  // Pages only: API routes answer 401 themselves; sign-in, no-access and static files stay open.
  matcher: ['/((?!api|sign-in|no-access|_next|favicon.ico|logo.jpg|fixtures).*)'],
}
