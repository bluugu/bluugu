import styles from './MoveNotice.module.css'

/** A short note when a drag-and-drop move couldn't be saved. */
export function MoveNotice({ message, onClose }: { message: string | null; onClose: () => void }) {
  if (!message) return null
  return (
    <div className={styles.notice} role="alert">
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss">×</button>
    </div>
  )
}
