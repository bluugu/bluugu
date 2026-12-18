'use client'
import { STAGES, progressFor, stageStep, type Stage } from '@/lib/domain'
import styles from './ItemForm.module.css'

export function StageStepper({ value, onChange }: { value: Stage | null; onChange: (s: Stage | null) => void }) {
  const at = value ? STAGES.indexOf(value) : -1
  const p = progressFor(value)
  return (
    <fieldset className={styles.field}>
      <legend className={styles.label}>Stage</legend>
      <div className={styles.stepper}>
        {STAGES.map((s, i) => (
          <label key={s} className={`${styles.step} ${i < at ? styles.stepDone : ''} ${i === at ? styles.stepNow : ''}`}>
            <input type="radio" name="stage" value={s} checked={value === s} onChange={() => onChange(s)} onClick={() => value === s && onChange(null)} />
            <span className={styles.stepBar} />
            <span className={styles.stepName}>{s}</span>
          </label>
        ))}
      </div>
      <p className={styles.progressNote}>
        {value && p !== null
          ? `Progress: ${p}% (stage ${stageStep(value)} of 6 done) — worked out from the stage, and kept in sync with the Notion database.`
          : 'Pick a stage to show progress.'}
      </p>
    </fieldset>
  )
}
