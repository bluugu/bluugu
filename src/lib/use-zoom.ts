'use client'
import { useEffect, useRef, useState, type RefObject } from 'react'

export const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5] as const
const WHEEL_STEP = 40

export interface Zoom {
  zoom: number
  canIn: boolean
  canOut: boolean
  zoomIn: () => void
  zoomOut: () => void
}

/** Timeline zoom levels, also driven by ctrl/⌘ + scroll and trackpad pinch on `ref`. */
export function useZoom(ref: RefObject<HTMLElement | null>): Zoom {
  const [i, setI] = useState(ZOOMS.indexOf(1))
  const zoomIn = () => setI((v) => Math.min(ZOOMS.length - 1, v + 1))
  const zoomOut = () => setI((v) => Math.max(0, v - 1))
  const acc = useRef(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault() // stop the browser zooming the whole page
      acc.current += e.deltaY
      if (Math.abs(acc.current) < WHEEL_STEP) return
      const dir = acc.current < 0 ? 1 : -1
      acc.current = 0
      setI((v) => Math.min(ZOOMS.length - 1, Math.max(0, v + dir)))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [ref])

  return { zoom: ZOOMS[i], canIn: i < ZOOMS.length - 1, canOut: i > 0, zoomIn, zoomOut }
}
