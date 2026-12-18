// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { withRetry } from './retry'

function failTimes(n: number, err: Record<string, unknown>) {
  let calls = 0
  const fn = async () => {
    calls += 1
    if (calls <= n) throw Object.assign(new Error('boom'), err)
    return 'ok'
  }
  return Object.assign(fn, { calls: () => calls })
}

describe('withRetry', () => {
  it('retries rate limits then succeeds', async () => {
    const fn = failTimes(2, { status: 429 })
    await expect(withRetry(fn, { baseMs: 1 })).resolves.toBe('ok')
    expect(fn.calls()).toBe(3)
  })
  it('gives up after 4 tries and rethrows', async () => {
    const fn = failTimes(9, { status: 503 })
    await expect(withRetry(fn, { baseMs: 1 })).rejects.toMatchObject({ status: 503 })
    expect(fn.calls()).toBe(4)
  })
  it('does not retry a 400', async () => {
    const fn = failTimes(1, { status: 400 })
    await expect(withRetry(fn, { baseMs: 1 })).rejects.toMatchObject({ status: 400 })
    expect(fn.calls()).toBe(1)
  })
  it('retries network timeouts', async () => {
    const fn = failTimes(1, { code: 'notionhq_client_request_timeout' })
    await expect(withRetry(fn, { baseMs: 1 })).resolves.toBe('ok')
  })
  it('honours Retry-After seconds', async () => {
    const waits: number[] = []
    const fn = failTimes(1, { status: 429, headers: { 'retry-after': '2' } })
    await withRetry(fn, { baseMs: 1, sleep: async (ms) => { waits.push(ms) } })
    expect(waits).toEqual([2000])
  })
})
