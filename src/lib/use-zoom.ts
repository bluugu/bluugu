'use client'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'

/** Where the − / + buttons stop. Pinch and ctrl/⌘ + scroll can rest anywhere in between. */
export const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5] as const
const MIN = ZOOMS[0]
const MAX = ZOOMS[ZOOMS.length - 1]
/** Share of the remaining distance covered each frame: an ease-out glide. */
const EASE = 0.22
const DONE = 0.002

export interface Zoom {
  /** The size being shown or glided to (for the % label). */
  zoom: number
  canIn: boolean
  canOut: boolean
  zoomIn: () => void
  zoomOut: () => void
  /** The live size right now, mid-glide included. */
  live: RefObject<number>
}

const clamp = (z: number) => Math.min(MAX, Math.max(MIN, z))
const round = (z: number) => Math.round(z * 1000) / 1000

/**
 * Smooth zoom for a timeline strip. The size lives in the strip's `--zoom` CSS variable,
 * changed frame by frame without re-rendering React, gliding to its target. The spot under
 * the pointer (or the middle, for the buttons) stays still while everything grows or shrinks.
 * Driven by the buttons, ctrl/⌘ + scroll, and trackpad pinch (Safari's gesture events too).
 */
export function useZoom(ref: RefObject<HTMLElement | null>): Zoom {
  const live = useRef(1)
  const target = useRef(1)
  const [shown, setShown] = useState(1)
  const frame = useRef<number | null>(null)
  // The content point held still: x in the content at zoom 1, and where it sits on screen.
  const hold = useRef<{ x: number; at: number; lastLeft: number } | null>(null)

  useLayoutEffect(() => {
    ref.current?.style.setProperty('--zoom', '1')
  }, [ref])

  const apply = useCallback((z: number) => {
    const el = ref.current
    if (!el) return
    const h = hold.current
    // If something else scrolled the strip mid-glide, re-take the spot to hold.
    if (h && Math.abs(el.scrollLeft - h.lastLeft) > 1) h.x = (el.scrollLeft + h.at) / live.current
    el.style.setProperty('--zoom', String(z))
    live.current = z
    if (h) {
      el.scrollLeft = h.x * z - h.at
      h.lastLeft = el.scrollLeft
    }
  }, [ref])

  /** One glide frame; keeps asking for the next frame until it reaches the target. */
  const tick = useCallback(() => {
    const step = () => {
      const t = target.current
      let z = live.current + (t - live.current) * EASE
      const finished = Math.abs(t - z) < DONE
      if (finished) z = t
      apply(round(z))
      if (finished) {
        frame.current = null
        hold.current = null
        setShown(t)
        return
      }
      frame.current = requestAnimationFrame(step)
    }
    step()
  }, [apply])

  /** Glide toward `to`, holding still the spot `at` px from the strip's left edge. */
  const glideTo = useCallback((to: number, at: number) => {
    const el = ref.current
    if (!el) return
    to = round(clamp(to))
    target.current = to
    if (!hold.current || Math.abs(hold.current.at - at) > 2) {
      hold.current = { x: (el.scrollLeft + at) / live.current, at, lastLeft: el.scrollLeft }
    }
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      apply(to)
      hold.current = null
      setShown(to)
      return
    }
    if (frame.current === null) frame.current = requestAnimationFrame(tick)
  }, [ref, apply, tick])

  const middle = () => (ref.current?.clientWidth ?? 0) / 2
  const zoomIn = () => {
    const next = ZOOMS.find((s) => s > target.current + 0.001) ?? MAX
    setShown(next)
    glideTo(next, middle())
  }
  const zoomOut = () => {
    const next = [...ZOOMS].reverse().find((s) => s < target.current - 0.001) ?? MIN
    setShown(next)
    glideTo(next, middle())
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault() // stop the browser zooming the whole page
      const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY
      // Trackpad pinches send many small steps; a mouse wheel sends big notches.
      const pinch = e.deltaMode === 0 && Math.abs(dy) < 40
      const factor = Math.exp(-Math.max(-300, Math.min(300, dy)) * (pinch ? 0.01 : 0.002))
      glideTo(target.current * factor, e.clientX - el.getBoundingClientRect().left)
    }
    // Safari pinch
    let gestureStart = 1
    const onGestureStart = (e: Event) => { e.preventDefault(); gestureStart = target.current }
    const onGestureChange = (e: Event) => {
      e.preventDefault()
      const g = e as Event & { scale: number; clientX: number }
      glideTo(gestureStart * g.scale, g.clientX - el.getBoundingClientRect().left)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('gesturestart', onGestureStart)
    el.addEventListener('gesturechange', onGestureChange)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('gesturestart', onGestureStart)
      el.removeEventListener('gesturechange', onGestureChange)
      if (frame.current !== null) cancelAnimationFrame(frame.current)
      frame.current = null
    }
  }, [ref, glideTo])

  return { zoom: shown, canIn: shown < MAX - 0.001, canOut: shown > MIN + 0.001, zoomIn, zoomOut, live }
}
