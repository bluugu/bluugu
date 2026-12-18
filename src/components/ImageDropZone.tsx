'use client'
import { useRef, useState } from 'react'
import type { PlannerImage } from '@/lib/domain'
import { downsizeImage } from '@/lib/images/resize'
import styles from './ItemForm.module.css'

type Entry =
  | { kind: 'kept'; id: string; key: string; src: string; name: string }
  | { kind: 'new'; id: string; uploadId: string; src: string; name: string }
  | { kind: 'uploading'; id: string; src: string; name: string }

let seq = 0

/** Images: drop or pick, shrink, upload to Notion, reorder (first = cover), remove. */
export function ImageDropZone({ initial, onBusyChange }: { initial: PlannerImage[]; onBusyChange: (busy: boolean) => void }) {
  const [entries, setEntries] = useState<Entry[]>(() => initial.map((i) => ({ kind: 'kept', id: i.fileKey, key: i.fileKey, src: i.src, name: i.name })))
  const [error, setError] = useState<string | null>(null)
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const busy = useRef(0)

  const setBusy = (d: number) => { busy.current += d; onBusyChange(busy.current > 0) }

  async function addFiles(files: FileList | File[]) {
    setError(null)
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) { setError(`${file.name} isn't an image.`); continue }
      const id = `up-${++seq}`
      const src = URL.createObjectURL(file)
      setEntries((e) => [...e, { kind: 'uploading', id, src, name: file.name }])
      setBusy(1)
      try {
        const small = await downsizeImage(file)
        const body = new FormData()
        body.set('file', new File([small], file.name.replace(/\.\w+$/, '') + (small.type === 'image/webp' ? '.webp' : '.jpg'), { type: small.type }))
        const res = await fetch('/api/uploads', { method: 'POST', body })
        const json = await res.json().catch(() => ({}))
        if (!res.ok || !json.uploadId) throw new Error(json.error ?? 'Upload failed. Please try again.')
        setEntries((e) => e.map((x) => (x.id === id ? { kind: 'new', id, uploadId: json.uploadId, src, name: file.name } : x)))
      } catch (err) {
        setEntries((e) => e.filter((x) => x.id !== id))
        setError(err instanceof Error ? err.message : 'Upload failed. Please try again.')
      } finally {
        setBusy(-1)
      }
    }
  }

  const move = (i: number, d: -1 | 1) => setEntries((e) => {
    const j = i + d
    if (j < 0 || j >= e.length) return e
    const next = [...e]
    ;[next[i], next[j]] = [next[j], next[i]]
    return next
  })
  const remove = (id: string) => setEntries((e) => e.filter((x) => x.id !== id))
  const cover = entries[0]

  return (
    <div className={styles.images}>
      <button
        type="button"
        className={`${styles.drop} ${over ? styles.dropOver : ''}`}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void addFiles(e.dataTransfer.files) }}
      >
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover.src} alt="" className={styles.coverImg} />
        ) : (
          <span className={styles.dropText}><span className={styles.plus}>+</span>Drop images here or click to upload<small>First image = cover on the timeline card</small></span>
        )}
      </button>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = '' }} />
      <div className={styles.thumbs}>
        {entries.map((x, i) => (
          <div key={x.id} className={`${styles.thumb} ${x.kind === 'uploading' ? styles.thumbBusy : ''}`} title={i === 0 ? `${x.name} (cover)` : x.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.src} alt={x.name} />
            <span className={styles.thumbActions}>
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${x.name} earlier`}>‹</button>
              <button type="button" onClick={() => remove(x.id)} aria-label={`Remove ${x.name}`}>×</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === entries.length - 1} aria-label={`Move ${x.name} later`}>›</button>
            </span>
            {x.kind === 'kept' && <input type="hidden" name="keepImageKeys" value={x.key} />}
            {x.kind === 'new' && <input type="hidden" name="newUploadIds" value={x.uploadId} />}
          </div>
        ))}
        <button type="button" className={styles.addThumb} onClick={() => input.current?.click()} aria-label="Add images">+</button>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  )
}
