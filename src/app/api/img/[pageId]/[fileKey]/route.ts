import { getUser } from '@/lib/auth/require-user'
import { ensureMirrored } from '@/lib/images/mirror'

export async function GET(_req: Request, ctx: { params: Promise<{ pageId: string; fileKey: string }> }) {
  if (!(await getUser())) return new Response('Sign in required', { status: 401 })
  const { pageId, fileKey } = await ctx.params
  const img = await ensureMirrored(pageId, fileKey)
  if (!img) return new Response('Not found', { status: 404 })
  return new Response(img.body as BodyInit, {
    headers: {
      'content-type': img.contentType,
      'cache-control': 'private, max-age=86400',
      'x-content-type-options': 'nosniff',
    },
  })
}
