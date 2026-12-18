import { progressFor, stageStep, type Stage } from '@/lib/domain'
import styles from './Progress.module.css'

/** Commission progress: "{stage} · {n}/6" + "{p}%" and a bar. Nothing when there's no stage. */
export function Progress({ stage, compact = false }: { stage: Stage | null; compact?: boolean }) {
  const p = progressFor(stage)
  if (stage === null || p === null) return null
  return (
    <div className={styles.wrap}>
      {!compact && (
        <div className={styles.row}>
          <span>{`${stage} · ${stageStep(stage)}/6`}</span>
          <span className={styles.pct}>{`${p}%`}</span>
        </div>
      )}
      <div className={compact ? styles.barThin : styles.bar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-label={`${stage}, ${p}%`}>
        <div className={styles.fill} style={{ width: `${p}%` }} />
      </div>
    </div>
  )
}
