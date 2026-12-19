'use client'
import { useState, useTransition, type FormEvent } from 'react'
import Link from 'next/link'
import { EVENT_COLOURS, LINES, STATUSES, TYPES, eventColourHex, type Collection, type EventColour, type Item, type ItemType, type Line, type Stage, type Status } from '@/lib/domain'
import { dueDateOf, setDueDate } from '@/lib/item-form'
import { saveItem, deleteItem, createCollection, type SaveState } from '@/app/actions'
import { ChipGroup } from './ChipGroup'
import { StageStepper } from './StageStepper'
import { ImageDropZone } from './ImageDropZone'
import styles from './ItemForm.module.css'

const FORMATS = ['reel', 'carousel', 'still'] as const
const PLATFORMS = ['instagram', 'tiktok', 'other'] as const

interface Props {
  collections: Collection[]
  item?: Item | null
  initialDate?: string | null
}

export function ItemForm({ collections: initialCollections, item, initialDate }: Props) {
  const editing = !!item
  const [title, setTitle] = useState(item?.title === 'Untitled' ? '' : (item?.title ?? ''))
  const [line, setLine] = useState<Line | null>(item?.line ?? null)
  const [type, setType] = useState<ItemType | null>(item?.type ?? null)
  const [status, setStatus] = useState<Status | null>(item?.status ?? null)
  const [range, setRange] = useState({ start: item?.start ?? initialDate ?? null, end: item?.end ?? null })
  const [collectionId, setCollectionId] = useState(item?.collectionId ?? '')
  const [link, setLink] = useState(item?.link ?? '')
  const [client, setClient] = useState(item?.client ?? '')
  const [stage, setStage] = useState<Stage | null>(item?.stage ?? null)
  const [format, setFormat] = useState<string | null>(item?.format ?? null)
  const [hook, setHook] = useState(item?.hook ?? '')
  const [platform, setPlatform] = useState<string | null>(item?.platform ?? null)
  const [colour, setColour] = useState<EventColour>(item?.colour ?? 'Pink')
  const [notes, setNotes] = useState('')
  const [collections, setCollections] = useState(initialCollections)
  const [adding, setAdding] = useState(false)
  const [newCol, setNewCol] = useState({ name: '', line: '', season: '' })
  const [colError, setColError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<SaveState>(null)
  const [pending, start] = useTransition()

  const errors = result?.errors ?? {}
  const isCommission = type === 'Commission / Collab'

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    start(async () => {
      const r = await saveItem(null, fd)
      setResult(r)
    })
  }

  function onDelete() {
    if (!item || !window.confirm("Move this item to Notion's trash?")) return
    start(async () => {
      const r = await deleteItem(item.id)
      if (r && !r.ok) setResult({ ok: false, reason: 'notion', message: r.message })
    })
  }

  function addCollection() {
    const fd = new FormData()
    fd.set('name', newCol.name)
    fd.set('line', newCol.line)
    fd.set('season', newCol.season)
    setColError(null)
    start(async () => {
      const r = await createCollection(fd)
      if (!r.ok) { setColError(r.message); return }
      setCollections((c) => [...c, { id: r.id, name: newCol.name.trim(), line: (newCol.line || null) as Line | null, season: newCol.season.trim() || null, cover: null, link: null }])
      setCollectionId(r.id)
      setAdding(false)
      setNewCol({ name: '', line: '', season: '' })
    })
  }

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {item && <input type="hidden" name="id" value={item.id} />}
      {item && <input type="hidden" name="lastEdited" value={item.lastEdited} />}

      <ImageDropZone initial={item?.images ?? []} onBusyChange={setUploading} />

      <div className={styles.fields}>
        <h1 className={styles.heading}>{editing ? 'Edit item' : 'New item'}</h1>
        <p className={styles.sub}>Saves to the planner and to Notion at the same time.</p>

        {result && !result.ok && result.reason !== 'invalid' && (
          <div className={styles.banner} role="alert">
            <span>{result.message}</span>
            {result.reason === 'conflict' && <button type="button" onClick={() => window.location.reload()}>Reload</button>}
          </div>
        )}

        <div className={styles.field}>
          <label className={styles.label} htmlFor="title">Title</label>
          <input id="title" name="title" className={styles.input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. SS27 Drop 01 — teaser reel" aria-invalid={!!errors.title} />
          {errors.title && <p className={styles.error}>{errors.title}</p>}
        </div>

        <ChipGroup name="line" legend="Line" options={LINES} value={line} onChange={setLine} />
        <ChipGroup name="type" legend="Type" hint="sets the tag colour" options={TYPES} value={type} onChange={setType} />

        {type === 'Event' && (
          <fieldset className={styles.field}>
            <legend className={styles.label}>Colour<span className={styles.hint}>the band across its dates on the timeline</span></legend>
            <div className={styles.swatches}>
              {EVENT_COLOURS.map((c) => (
                <label key={c} className={styles.swatch} title={c} style={{ ['--swatch' as string]: eventColourHex(c) }}>
                  <input type="radio" name="colour" value={c} checked={colour === c} onChange={() => setColour(c)} aria-label={c} />
                  <span aria-hidden="true" />
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className={styles.field}>
          <span className={styles.label}>Date<span className={styles.hint}>one day, or a start → end range for dev / commissions</span></span>
          <div className={styles.two}>
            <div>
              <label className={styles.srOnly} htmlFor="start">Start date</label>
              <input id="start" name="start" type="date" className={styles.input} value={range.start ?? ''} onChange={(e) => setRange((r) => ({ ...r, start: e.target.value || null }))} aria-invalid={!!errors.start} />
              {errors.start && <p className={styles.error}>{errors.start}</p>}
            </div>
            <div>
              <label className={styles.srOnly} htmlFor="end">End date</label>
              <input id="end" name="end" type="date" className={styles.input} value={range.end ?? ''} onChange={(e) => setRange((r) => ({ ...r, end: e.target.value || null }))} aria-invalid={!!errors.end} />
              {errors.end && <p className={styles.error}>{errors.end}</p>}
            </div>
          </div>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="collectionId">Collection<span className={styles.hint}>groups it in the side panel and Season images</span></label>
          <div className={styles.withAction}>
            <select id="collectionId" name="collectionId" className={styles.input} value={collectionId} onChange={(e) => setCollectionId(e.target.value)}>
              <option value="">No collection</option>
              {collections.map((c) => <option key={c.id} value={c.id}>{c.name}{c.season ? ` · ${c.season}` : ''}</option>)}
            </select>
            <button type="button" className={styles.textButton} onClick={() => setAdding((a) => !a)}>+ New collection</button>
          </div>
          {adding && (
            <div className={styles.newCol}>
              <input aria-label="Collection name" className={styles.input} placeholder="Name" value={newCol.name} onChange={(e) => setNewCol({ ...newCol, name: e.target.value })} />
              <select aria-label="Collection line" className={styles.input} value={newCol.line} onChange={(e) => setNewCol({ ...newCol, line: e.target.value })}>
                <option value="">Line</option>
                {LINES.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
              <input aria-label="Season" className={styles.input} placeholder="Season (e.g. SS27)" value={newCol.season} onChange={(e) => setNewCol({ ...newCol, season: e.target.value })} />
              <button type="button" className={styles.secondary} onClick={addCollection} disabled={pending}>Add</button>
              {colError && <p className={styles.error}>{colError}</p>}
            </div>
          )}
        </div>

        <ChipGroup name="status" legend="Status" options={STATUSES} value={status} onChange={setStatus} />

        {type === 'Content' && (
          <div className={styles.box}>
            <ChipGroup name="format" legend="Format" options={FORMATS} value={format} onChange={setFormat} />
            <div className={styles.field}>
              <label className={styles.label} htmlFor="hook">Hook</label>
              <input id="hook" name="hook" className={styles.input} value={hook} onChange={(e) => setHook(e.target.value)} placeholder="The first line people see" />
            </div>
            <ChipGroup name="platform" legend="Platform" options={PLATFORMS} value={platform} onChange={setPlatform} />
          </div>
        )}
        {/* Values for fields hidden by the current Type are kept, never wiped. */}
        {type !== 'Content' && (<>
          {format && <input type="hidden" name="format" value={format} />}
          {hook && <input type="hidden" name="hook" value={hook} />}
          {platform && <input type="hidden" name="platform" value={platform} />}
        </>)}

        {isCommission ? (
          <div className={`${styles.box} ${styles.commission}`}>
            <div className={styles.boxHead}>Commission / Collab details</div>
            <div className={styles.two}>
              <div>
                <label className={styles.srOnly} htmlFor="client">Client</label>
                <input id="client" name="client" className={styles.input} value={client} onChange={(e) => setClient(e.target.value)} placeholder="Client / partner name" />
              </div>
              <div>
                <label className={styles.srOnly} htmlFor="due">Due date</label>
                <input id="due" type="date" className={styles.input} value={dueDateOf(range) ?? ''} onChange={(e) => setRange((r) => setDueDate(r, e.target.value))} />
              </div>
            </div>
            <StageStepper value={stage} onChange={setStage} />
          </div>
        ) : (<>
          {client && <input type="hidden" name="client" value={client} />}
          {stage && <input type="hidden" name="stage" value={stage} />}
        </>)}

        <div className={styles.field}>
          <label className={styles.label} htmlFor="link">Link<span className={styles.hint}>optional</span></label>
          <input id="link" name="link" type="url" className={styles.input} value={link} onChange={(e) => setLink(e.target.value)} placeholder="Product page, post, or Notion link" />
        </div>

        {editing ? (
          <p className={styles.sub}>Notes and the page body (Idea / Why / To-do) are edited in Notion, so they&apos;re never overwritten here.</p>
        ) : (
          <div className={styles.field}>
            <label className={styles.label} htmlFor="notes">Notes<span className={styles.hint}>optional</span></label>
            <textarea id="notes" name="notes" className={styles.textarea} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything else — sizes, materials, who's handling it…" />
          </div>
        )}

        {result && result.reason === 'invalid' && <p className={styles.error} role="alert">{result.message}</p>}

        <div className={styles.actions}>
          {editing && <button type="button" className={styles.danger} onClick={onDelete} disabled={pending}>Delete</button>}
          <span className={styles.spacer} />
          <Link href="/" className={styles.secondary}>Cancel</Link>
          <button type="submit" className={styles.primary} disabled={pending || uploading}>
            {uploading ? 'Uploading…' : pending ? 'Saving…' : 'Save item'}
          </button>
        </div>
      </div>
    </form>
  )
}
