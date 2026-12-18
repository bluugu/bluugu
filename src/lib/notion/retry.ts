// Retries Notion calls that fail for temporary reasons (rate limit, server hiccup, timeout).

const RETRY_STATUS = new Set([429, 500, 502, 503, 504])
const RETRY_CODES = new Set(['notionhq_client_request_timeout', 'rate_limited', 'service_unavailable', 'internal_server_error', 'ECONNRESET', 'ETIMEDOUT'])

export interface RetryOptions {
  tries?: number
  baseMs?: number
  sleep?: (ms: number) => Promise<void>
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

function retryable(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as { status?: number; code?: string }
  return (typeof e.status === 'number' && RETRY_STATUS.has(e.status)) || (typeof e.code === 'string' && RETRY_CODES.has(e.code))
}

function retryAfterMs(err: unknown): number | null {
  const headers = (err as { headers?: unknown })?.headers
  let v: string | null | undefined
  if (headers && typeof (headers as Headers).get === 'function') v = (headers as Headers).get('retry-after')
  else if (headers && typeof headers === 'object') v = (headers as Record<string, string>)['retry-after']
  const secs = v ? Number(v) : NaN
  return Number.isFinite(secs) && secs >= 0 ? secs * 1000 : null
}

export async function withRetry<T>(fn: () => Promise<T>, opts: RetryOptions = {}): Promise<T> {
  const tries = opts.tries ?? 4
  const baseMs = opts.baseMs ?? 400
  const sleep = opts.sleep ?? defaultSleep
  let last: unknown
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      return await fn()
    } catch (err) {
      last = err
      if (!retryable(err) || attempt === tries) break
      await sleep(retryAfterMs(err) ?? baseMs * 2 ** (attempt - 1))
    }
  }
  throw last
}
