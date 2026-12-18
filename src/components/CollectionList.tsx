import Link from 'next/link'
import { LINES, progressFor, stageStep, type Collection, type Item, type Line } from '@/lib/domain'
import { formatShort } from '@/lib/dates'
import { furthestCommission, keyDates, looseCommissions, nextDateFor } from '@/lib/collections'
import { placementDate } from '@/lib/timeline'
import { hrefWith, type ViewState } from '@/lib/view-state'
import { PlannerImage } from './PlannerImage'
import styles from './SidePanel.module.css'

function StageLine({ item }: { item: Item }) {
  const p = progressFor(item.stage)
  if (!item.stage || p === null) return null
  return (
    <>
      <div className={styles.bar} role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${p}%` }} /></div>
      <div className={styles.stage}>{`${item.stage} · ${stageStep(item.stage)}/6 · ${p}%`}</div>
    </>
  )
}

interface Row { key: string; href: string; title: string; image: Collection['cover']; meta: string; commission: Item | null }

export function CollectionList({ collections, items, state, today, lines }: {
  collections: Collection[]; items: Item[]; state: ViewState; today: string; lines: Line[] | 'all'
}) {
  const goTo = (date: string | null) => hrefWith('/', { ...state, anchor: date })
  const groups = new Map<Line | 'Other', Row[]>()
  const add = (line: Line | null, row: Row) => {
    const k = line ?? 'Other'
    groups.set(k, [...(groups.get(k) ?? []), row])
  }

  for (const c of collections) {
    const k = keyDates(c, items)
    const meta = [k.content && `Content ${formatShort(k.content)}`, k.web && `Web ${formatShort(k.web)}`, k.drop && `Drop ${formatShort(k.drop)}`].filter(Boolean).join(' · ')
    add(c.line, { key: c.id, href: goTo(nextDateFor(c, items, today)), title: c.name, image: c.cover, meta, commission: furthestCommission(c, items) })
  }
  for (const i of looseCommissions(items)) {
    const due = placementDate(i)
    add(i.line ?? 'Commission & Collab', { key: i.id, href: goTo(due), title: i.title, image: i.images[0] ?? null, meta: due ? `Due ${formatShort(due)}` : '', commission: i })
  }

  const order: (Line | 'Other')[] = [...LINES, 'Other']
  const shown = order.filter((l) => groups.has(l) && (lines === 'all' || l === 'Other' || lines.includes(l as Line)))
  if (shown.length === 0) return <p className={styles.emptyNote}>No collections in this season yet.</p>

  return (
    <div className={styles.groups}>
      {shown.map((line) => (
        <section key={line}>
          <h3 className={styles.groupHead}>{line}</h3>
          {groups.get(line)!.map((r) => (
            <Link key={r.key} href={r.href} className={styles.row}>
              <span className={styles.cover}><PlannerImage image={r.image} alt="" /></span>
              <span className={styles.rowText}>
                <span className={styles.rowTitle}>{r.title}</span>
                {r.meta && <span className={styles.meta}>{r.meta}</span>}
                {r.commission && <StageLine item={r.commission} />}
              </span>
            </Link>
          ))}
        </section>
      ))}
    </div>
  )
}
