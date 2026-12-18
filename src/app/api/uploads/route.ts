import { getUser } from '@/lib/auth/require-user'
import { getRepo } from '@/lib/repo'

const MAX_BYTES = 4_000_000
const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export async function POST(req: Request) {
  if (!(await getUser())) return Response.json({ error: 'Sign in required' }, { status: 401 })
  let file: FormDataEntryValue | null = null
  try {
    file = (await req.formData()).get('file')
  } catch {
    return Response.json({ error: 'No file' }, { status: 400 })
  }
  if (!(file instanceof Blob)) return Response.json({ error: 'No file' }, { status: 400 })
  if (file.size > MAX_BYTES) return Response.json({ error: 'That image is over 4 MB' }, { status: 413 })
  if (!TYPES.has(file.type)) return Response.json({ error: 'Images only (JPEG, PNG or WebP)' }, { status: 415 })
  const name = file instanceof File && file.name ? file.name : 'image.jpg'
  try {
    return Response.json(await getRepo().uploadImage(file, name))
  } catch (err) {
    console.error('Planner: upload failed', err)
    return Response.json({ error: "Notion didn't accept that image. Please try again." }, { status: 502 })
  }
}
