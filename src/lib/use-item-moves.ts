'use client'
import { useMemo, useState } from 'react'
import type { Item } from './domain'
import { movedDates } from './timeline'
import { moveItem } from '@/app/actions'

type Moved = { start: string; end: string | null; from: string }

/**
 * Drag-and-drop moves for the timeline. A dropped item shows on its new day at once;
 * the save to Notion runs behind it. If Notion says no, it goes back and `error` says why.
 * A move only applies to the version it was made on, so fresh data from Notion replaces it.
 */
export function useItemMoves(items: Item[]) {
  const [moved, setMoved] = useState<Record<string, Moved>>({})
  const [error, setError] = useState<string | null>(null)

  const shown = useMemo(
    () => items.map((i) => {
      const m = moved[i.id]
      return m && m.from === i.lastEdited ? { ...i, start: m.start, end: m.end } : i
    }),
    [items, moved],
  )

  const drop = (id: string, day: string) => {
    const it = shown.find((i) => i.id === id)
    const dates = it && movedDates(it, day)
    if (!it || !dates) return
    setError(null)
    setMoved((m) => ({ ...m, [id]: { ...dates, from: it.lastEdited } }))
    void moveItem(id, day, it.lastEdited)
      .then((r) => {
        if (r.ok) return
        setMoved((m) => { const rest = { ...m }; delete rest[id]; return rest })
        setError(r.message)
      })
      .catch(() => {
        setMoved((m) => { const rest = { ...m }; delete rest[id]; return rest })
        setError("Couldn't reach Notion, so the item stayed where it was.")
      })
  }

  return { shown, drop, error, clearError: () => setError(null) }
}
