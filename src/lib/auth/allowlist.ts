/** Is this email on the comma-separated allowlist (ALLOWED_EMAILS)? */
export function isAllowed(email: string | null | undefined, list: string | undefined = process.env.ALLOWED_EMAILS): boolean {
  const e = email?.trim().toLowerCase()
  if (!e || !list) return false
  return list.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean).includes(e)
}
