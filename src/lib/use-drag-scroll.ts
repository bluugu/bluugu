'use client'
import { useEffect, type RefObject } from 'react'

const THRESHOLD = 4

/**
 * Click-and-drag scrolling for mouse users: dragging moves the strip sideways and the
 * day under the pointer (any `[data-scroll-y]` element) up and down. A drag never opens
 * a card; a plain click still does.
 */
export function useDragScroll(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let start: { x: number; y: number; left: number; v: HTMLElement | null; top: number } | null = null
    let dragging = false

    const onMove = (e: MouseEvent) => {
      if (!start) return
      const dx = e.clientX - start.x
      const dy = e.clientY - start.y
      if (!dragging && Math.hypot(dx, dy) < THRESHOLD) return
      dragging = true
      el.dataset.dragging = 'true'
      el.scrollLeft = start.left - dx
      if (start.v) start.v.scrollTop = start.top - dy
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      start = null
      if (!dragging) return
      dragging = false
      delete el.dataset.dragging
      // The click that follows a drag must not open the card under the pointer.
      const block = (ev: Event) => { ev.preventDefault(); ev.stopPropagation() }
      el.addEventListener('click', block, { capture: true, once: true })
      setTimeout(() => el.removeEventListener('click', block, { capture: true }), 0)
    }
    const onDown = (e: MouseEvent) => {
      if (e.button !== 0) return
      const target = e.target as Element
      if (target.closest('input, textarea, select, button')) return
      const v = target.closest<HTMLElement>('[data-scroll-y]')
      start = { x: e.clientX, y: e.clientY, left: el.scrollLeft, v, top: v?.scrollTop ?? 0 }
      e.preventDefault() // no text selection or dragged-link ghost
      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    }
    el.addEventListener('mousedown', onDown)
    return () => {
      el.removeEventListener('mousedown', onDown)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [ref])
}
