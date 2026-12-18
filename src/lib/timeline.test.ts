import { describe, it, expect } from 'vitest'
import { placementDate, groupByDay, filterByLines, dayWindow, extendWindow } from './timeline'
import { item } from './test-helpers'

describe('timeline', () => {
  it('places commissions on their due date, others on start', () => {
    expect(placementDate(item({ type: 'Commission / Collab', start: '2026-12-01', end: '2026-12-17' }))).toBe('2026-12-17')
    expect(placementDate(item({ type: 'Commission / Collab', start: '2026-12-01', end: null }))).toBe('2026-12-01')
    expect(placementDate(item({ type: 'Content', start: '2026-12-18', end: '2026-12-20' }))).toBe('2026-12-18')
    expect(placementDate(item({ start: null }))).toBeNull()
  })

  it('groups by day with type order then title', () => {
    const dev = item({ type: 'Product dev', start: '2026-12-21', title: 'a' })
    const content = item({ type: 'Content', start: '2026-12-21', title: 'b' })
    const drop = item({ type: 'Product drop', start: '2026-12-21', title: 'c' })
    const unknown = item({ type: null, start: '2026-12-21', title: 'a' })
    const content2 = item({ type: 'Content', start: '2026-12-21', title: 'a' })
    const g = groupByDay([dev, unknown, content, drop, content2])
    expect(g.get('2026-12-21')!.map((i) => i.id)).toEqual([drop.id, content2.id, content.id, dev.id, unknown.id])
  })

  it('leaves undated items off', () => {
    const g = groupByDay([item({ start: null })])
    expect(g.size).toBe(0)
  })

  it('filters by line, unlined items only in all', () => {
    const a = item({ line: 'bluu' })
    const b = item({ line: null })
    expect(filterByLines([a, b], ['bluu'])).toEqual([a])
    expect(filterByLines([a, b], 'all')).toHaveLength(2)
  })

  it('builds and extends day windows', () => {
    expect(dayWindow('2026-12-18', 2, 2)).toEqual(['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'])
    expect(extendWindow(['2026-12-18', '2026-12-19'], 'past', 2)).toEqual(['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'])
    expect(extendWindow(['2026-12-18', '2026-12-19'], 'future', 1)).toEqual(['2026-12-18', '2026-12-19', '2026-12-20'])
  })
})
