'use client'
import styles from './ItemForm.module.css'

/** Pill-shaped single choice. Clicking the chosen pill again clears it. */
export function ChipGroup<T extends string>({ name, legend, hint, options, value, onChange }: {
  name: string; legend: string; hint?: string; options: readonly T[]; value: T | null; onChange: (v: T | null) => void
}) {
  return (
    <fieldset className={styles.field}>
      <legend className={styles.label}>{legend}{hint && <span className={styles.hint}>{hint}</span>}</legend>
      <div className={styles.chips}>
        {options.map((o) => (
          <label key={o} className={`${styles.chip} ${value === o ? styles.chipOn : ''}`}>
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} onClick={() => value === o && onChange(null)} />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
