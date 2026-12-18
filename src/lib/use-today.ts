'use client'
import { useSyncExternalStore } from 'react'
import { todayLocal } from './dates'

const noop = () => () => {}

/** The viewer's local "today" (null during server render, so it never mismatches). */
export function useToday(): string | null {
  return useSyncExternalStore(noop, todayLocal, () => null)
}
