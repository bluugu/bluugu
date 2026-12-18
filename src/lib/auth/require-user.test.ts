// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

const auth = vi.fn()
vi.mock('@/auth', () => ({ auth: () => auth() }))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => { throw Object.assign(new Error('NEXT_REDIRECT'), { to }) },
}))

import { requireUser, getUser, testBypassAllowed } from './require-user'

beforeEach(() => {
  auth.mockReset()
  vi.stubEnv('PLANNER_DATA', 'notion')
  vi.stubEnv('ALLOWED_EMAILS', 'owner@example.com')
})

describe('testBypassAllowed', () => {
  it('only in fake, non-Vercel, non-production', () => {
    expect(testBypassAllowed({ PLANNER_DATA: 'fake', NODE_ENV: 'development' })).toBe(true)
    expect(testBypassAllowed({ PLANNER_DATA: 'fake', NODE_ENV: 'development', VERCEL: '1' })).toBe(false)
    expect(testBypassAllowed({ PLANNER_DATA: 'fake', NODE_ENV: 'production' })).toBe(false)
    expect(testBypassAllowed({ PLANNER_DATA: 'notion', NODE_ENV: 'development' })).toBe(false)
  })
})

describe('requireUser', () => {
  it('sends signed-out visitors to sign in', async () => {
    auth.mockResolvedValue(null)
    await expect(requireUser()).rejects.toMatchObject({ to: '/sign-in' })
  })
  it('sends unlisted emails to no-access', async () => {
    auth.mockResolvedValue({ user: { email: 'stranger@example.com' } })
    await expect(requireUser()).rejects.toMatchObject({ to: '/no-access' })
  })
  it('returns the allowed user', async () => {
    auth.mockResolvedValue({ user: { email: 'Owner@example.com' } })
    await expect(requireUser()).resolves.toEqual({ email: 'Owner@example.com' })
  })
  it('getUser returns null instead of redirecting', async () => {
    auth.mockResolvedValue({ user: { email: 'stranger@example.com' } })
    await expect(getUser()).resolves.toBeNull()
  })
})
