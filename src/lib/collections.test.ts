import { describe, it, expect } from 'vitest'
import { keyDates, seasonsOf, defaultSeason, nextDateFor, collectionsForSeason, looseCommissions } from './collections'
import { item } from './test-helpers'
import type { Collection } from './domain'

const col = (id: string, season: string | null, o: Partial<Collection> = {}): Collection =>
  ({ id, name: id, line: 'bluu', season, cover: null, link: null, ...o })

const ss27drop = col('ss27', 'SS27')
const aw27 = col('aw27', 'AW27')
const emptyCollection = col('empty', 'SS27')
const items = [
  item({ collectionId: 'ss27', type: 'Content', start: '2026-12-20' }),
  item({ collectionId: 'ss27', type: 'Content', start: '2026-12-18' }),
  item({ collectionId: 'ss27', type: 'Website live', start: '2026-12-20' }),
  item({ collectionId: 'ss27', type: 'Product drop', start: '2026-12-21' }),
  item({ collectionId: 'aw27', type: 'Product dev', start: '2027-02-10' }),
  item({ collectionId: 'aw27', type: 'Product drop', start: '2027-03-01' }),
]

describe('collections', () => {
  it('finds the earliest key dates per type', () => {
    expect(keyDates(ss27drop, items)).toEqual({ content: '2026-12-18', web: '2026-12-20', drop: '2026-12-21' })
    expect(keyDates(emptyCollection, items)).toEqual({ content: null, web: null, drop: null })
  })
  it('orders seasons by earliest item date', () => {
    expect(seasonsOf([aw27, ss27drop, col('x', null)], items)).toEqual(['SS27', 'AW27'])
  })
  it('defaults to the season running today, else the next, else the last', () => {
    const cols = [ss27drop, aw27]
    expect(defaultSeason(['SS27', 'AW27'], cols, items, '2026-12-18')).toBe('SS27')
    expect(defaultSeason(['SS27', 'AW27'], cols, items, '2027-01-15')).toBe('AW27')
    expect(defaultSeason(['SS27', 'AW27'], cols, items, '2028-01-01')).toBe('AW27')
    expect(defaultSeason([], cols, items, '2026-12-18')).toBeNull()
  })
  it('jumps to the next date on or after today, else the latest', () => {
    expect(nextDateFor(ss27drop, items, '2026-12-19')).toBe('2026-12-20')
    expect(nextDateFor(ss27drop, items, '2027-06-01')).toBe('2026-12-21')
    expect(nextDateFor(emptyCollection, items, '2026-12-19')).toBeNull()
  })
  it('lists season-less collections under every season', () => {
    const loose = col('loose', null)
    expect(collectionsForSeason([ss27drop, aw27, loose], 'SS27').map((c) => c.id)).toEqual(['ss27', 'loose'])
    expect(collectionsForSeason([ss27drop, aw27, loose], null)).toHaveLength(3)
  })
  it('finds commissions that belong to no collection', () => {
    const c = item({ type: 'Commission / Collab', collectionId: null })
    expect(looseCommissions([c, ...items])).toEqual([c])
  })
})
