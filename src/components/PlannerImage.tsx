'use client'
import { useState } from 'react'
import type { PlannerImage as Img } from '@/lib/domain'
import styles from './PlannerImage.module.css'

/** A private planner image, or a grey placeholder when missing or broken. */
export function PlannerImage({ image, alt, className }: { image: Img | null; alt: string; className?: string }) {
  const [broken, setBroken] = useState(false)
  if (!image || broken) {
    return (
      <div className={`${styles.placeholder} ${className ?? ''}`} data-testid="image-placeholder" aria-hidden>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="0" y1="0" x2="100" y2="100" /><line x1="100" y1="0" x2="0" y2="100" /></svg>
      </div>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- private route, no optimiser
    <img className={`${styles.img} ${className ?? ''}`} src={image.src} alt={alt} loading="lazy" decoding="async" onError={() => setBroken(true)} />
  )
}
