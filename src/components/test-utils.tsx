import { vi } from 'vitest'

export const push = vi.fn()
export const refresh = vi.fn()
export let pathname = '/'
export let search = ''
export function setLocation(p: string, s = '') { pathname = p; search = s }

/** Call at the top of a component test file: vi.mock('next/navigation', () => navMock()) */
export function navMock() {
  return {
    useRouter: () => ({ push, refresh, replace: push, prefetch: vi.fn() }),
    usePathname: () => pathname,
    useSearchParams: () => new URLSearchParams(search),
    redirect: vi.fn(),
  }
}
