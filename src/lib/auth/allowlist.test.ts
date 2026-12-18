import { describe, it, expect } from 'vitest'
import { isAllowed } from './allowlist'

describe('isAllowed', () => {
  it('matches case- and space-insensitively', () => {
    expect(isAllowed('Owner@Example.com ', 'owner@example.com')).toBe(true)
    expect(isAllowed('a@x.com', ' a@x.com , b@y.com ')).toBe(true)
  })
  it('rejects others and blanks', () => {
    expect(isAllowed('c@z.com', 'a@x.com,b@y.com')).toBe(false)
    expect(isAllowed(null, 'a@x.com')).toBe(false)
    expect(isAllowed(undefined, 'a@x.com')).toBe(false)
    expect(isAllowed('a@x.com', '')).toBe(false)
    expect(isAllowed('a@x.com', undefined)).toBe(false)
    expect(isAllowed('', ',')).toBe(false)
  })
})
