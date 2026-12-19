'use client'
import { useEffect, useRef, type RefObject } from 'react'

const THRESHOLD = 4
/** How long a card must be held still before it lifts. */
export const HOLD_MS = 250
/** Near the strip's edge while carrying a card, scroll this much per move. */
const EDGE_PX = 60
const EDGE_STEP = 14

export interface DragScrollOptions {
  /** A card (`[data-item-id]`) held and dropped on a day (`[data-day]`) other than its own. */
  onDropItem?: (itemId: string, day: string) => void
}

/**
 * Mouse dragging on the timeline.
 * - Click and drag anywhere: scrolls sideways, and up and down inside a day (`[data-scroll-y]`).
 * - Press and hold a card, then drag: carries the card; let go over another day to move it there.
 * A drag never opens a card; a plain click still does.
 */
export function useDragScroll(ref: RefObject<HTMLElement | null>, options: DragScrollOptions = {}): void {
  const onDrop = useRef(options.onDropItem)
  useEffect(() => { onDrop.current = options.onDropItem })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let start: { x: number; y: number; left: number; v: HTMLElement | null; top: number } | null = null
    let dragging = false
    let holdTimer: ReturnType<typeof setTimeout> | null = null
    let carried: { card: HTMLElement; id: string; from: string | null; ghost: HTMLElement; dx: number; dy: number } | null = null
    let target: HTMLElement | null = null

    const setTarget = (next: HTMLElement | null) => {
      if (next === target) return
      if (target) delete target.dataset.dropTarget
      target = next
      if (target) target.dataset.dropTarget = 'true'
    }
    const dayAt = (x: number, y: number) => {
      const hit = typeof document.elementFromPoint === 'function' ? document.elementFromPoint(x, y) : null
      const day = hit?.closest<HTMLElement>('[data-day]') ?? null
      return day && el.contains(day) ? day : null
    }

    const lift = (card: HTMLElement, x: number, y: number) => {
      const id = card.dataset.itemId
      if (!id) return
      const rect = card.getBoundingClientRect()
      // The copy that follows the pointer: an unzoomed wrapper (so left/top are plain pixels)
      // around a clone at the column's zoom (so it matches the card's size).
      const zoom = Number(card.closest<HTMLElement>('[data-day]')?.style.zoom) || 1
      const ghost = document.createElement('div')
      ghost.dataset.ghost = 'true'
      ghost.setAttribute('aria-hidden', 'true')
      Object.assign(ghost.style, { position: 'fixed', left: `${rect.left}px`, top: `${rect.top}px`, pointerEvents: 'none', zIndex: '50' })
      const copy = card.cloneNode(true) as HTMLElement
      copy.removeAttribute('data-item-id')
      Object.assign(copy.style, { zoom: String(zoom), width: `${rect.width / zoom}px`, margin: '0', display: 'block' })
      ghost.appendChild(copy)
      document.body.appendChild(ghost)
      card.dataset.lifted = 'true'
      el.dataset.carrying = 'true'
      carried = { card, id, from: card.closest<HTMLElement>('[data-day]')?.dataset.day ?? null, ghost, dx: x - rect.left, dy: y - rect.top }
      setTarget(dayAt(x, y))
    }

    const onMove = (e: MouseEvent) => {
      if (!start) return
      if (carried) {
        carried.ghost.style.left = `${e.clientX - carried.dx}px`
        carried.ghost.style.top = `${e.clientY - carried.dy}px`
        const r = el.getBoundingClientRect()
        if (r.width > 0) {
          if (e.clientX < r.left + EDGE_PX) el.scrollLeft -= EDGE_STEP
          else if (e.clientX > r.right - EDGE_PX) el.scrollLeft += EDGE_STEP
        }
        setTarget(dayAt(e.clientX, e.clientY))
        return
      }
      const dx = e.clientX - start.x
      const dy = e.clientY - start.y
      if (!dragging && Math.hypot(dx, dy) < THRESHOLD) return
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null } // moved before the hold: it's a scroll
      dragging = true
      el.dataset.dragging = 'true'
      el.scrollLeft = start.left - dx
      if (start.v) start.v.scrollTop = start.top - dy
    }

    const blockNextClick = () => {
      // The click that follows a drag must not open the card under the pointer.
      const block = (ev: Event) => { ev.preventDefault(); ev.stopPropagation() }
      el.addEventListener('click', block, { capture: true, once: true })
      setTimeout(() => el.removeEventListener('click', block, { capture: true }), 0)
    }

    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = null }
      start = null
      if (carried) {
        const { card, id, from, ghost } = carried
        const day = target?.dataset.day
        ghost.remove()
        delete card.dataset.lifted
        delete el.dataset.carrying
        setTarget(null)
        carried = null
        blockNextClick()
        if (day && day !== from) onDrop.current?.(id, day)
        return
      }
      if (!dragging) return
      dragging = false
      delete el.dataset.dragging
      blockNextClick()
    }

    const onDown = (e: MouseEvent) => {
      if (e.button !== 0) return
      const t = e.target as Element
      if (t.closest('input, textarea, select, button')) return
      const v = t.closest<HTMLElement>('[data-scroll-y]')
      start = { x: e.clientX, y: e.clientY, left: el.scrollLeft, v, top: v?.scrollTop ?? 0 }
      dragging = false
      e.preventDefault() // no text selection or dragged-link ghost
      const card = t.closest<HTMLElement>('[data-item-id]')
      if (card && el.contains(card) && onDrop.current) {
        const { clientX, clientY } = e
        holdTimer = setTimeout(() => { holdTimer = null; lift(card, clientX, clientY) }, HOLD_MS)
      }
      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    }

    el.addEventListener('mousedown', onDown)
    return () => {
      el.removeEventListener('mousedown', onDown)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      if (holdTimer) clearTimeout(holdTimer)
      carried?.ghost.remove()
    }
  }, [ref])
}
