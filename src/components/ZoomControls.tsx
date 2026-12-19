'use client'
import type { Zoom } from '@/lib/use-zoom'
import styles from './ZoomControls.module.css'

export function ZoomControls({ zoom }: { zoom: Zoom }) {
  return (
    <div className={styles.zoom} role="group" aria-label="Zoom">
      <button type="button" onClick={zoom.zoomOut} disabled={!zoom.canOut} aria-label="Zoom out">−</button>
      <span className={styles.level}>{Math.round(zoom.zoom * 100)}%</span>
      <button type="button" onClick={zoom.zoomIn} disabled={!zoom.canIn} aria-label="Zoom in">+</button>
    </div>
  )
}
