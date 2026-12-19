import { describe, it, expect } from 'vitest'
import { placementDate, groupByDay, filterByLines, dayWindow, extendWindow, periodsOf, periodsOn, periodLabelsOn, movedDates } from './timeline'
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

describe('event periods', () => {
  const trip = item({ id: 'trip', type: 'Event', title: 'China trip', start: '2026-12-14', end: '2026-12-28' })
  const cny = item({ id: 'cny', type: 'Event', title: 'CNY', start: '2026-12-20', end: '2026-12-22' })
  const single = item({ id: 'one', type: 'Event', title: 'Fair', start: '2026-12-30' })

  it('keeps events off the day cards', () => {
    expect(groupByDay([trip, item({ start: '2026-12-14' })]).get('2026-12-14')).toHaveLength(1)
  })
  it('turns dated events into periods, one day when there is no end', () => {
    const ps = periodsOf([trip, single, item({ type: 'Event', start: null })])
    expect(ps.map((p) => [p.item.id, p.start, p.end])).toEqual([['trip', '2026-12-14', '2026-12-28'], ['one', '2026-12-30', '2026-12-30']])
  })
  it('gives overlapping periods their own lanes', () => {
    const ps = periodsOf([cny, trip, single])
    expect(Object.fromEntries(ps.map((p) => [p.item.id, p.lane]))).toEqual({ trip: 0, cny: 1, one: 0 })
  })
  it('finds the periods covering a day', () => {
    const ps = periodsOf([trip, cny])
    expect(periodsOn(ps, '2026-12-21').map((p) => p.item.id)).toEqual(['trip', 'cny'])
    expect(periodsOn(ps, '2026-12-29')).toEqual([])
  })

  it('names a period on its first day, the first day shown, and each Monday it runs through', () => {
    const ps = periodsOf([trip])
    const named = (d: string) => periodLabelsOn(ps, d, '2026-12-01').length
    expect(named('2026-12-14')).toBe(1) // starts (a Monday)
    expect(named('2026-12-15')).toBe(0)
    expect(named('2026-12-21')).toBe(1) // next Monday
    expect(named('2026-12-28')).toBe(1) // Monday, last day
    expect(periodLabelsOn(ps, '2026-12-16', '2026-12-16').length).toBe(1) // strip opens mid-trip
  })
})

describe('moving an item to another day', () => {
  it('moves a one-day item to the day it was dropped on', () => {
    expect(movedDates(item({ start: '2026-12-18', end: null }), '2026-12-22')).toEqual({ start: '2026-12-22', end: null })
  })
  it('keeps a range the same length', () => {
    expect(movedDates(item({ start: '2026-12-15', end: '2026-12-19' }), '2026-12-22')).toEqual({ start: '2026-12-22', end: '2026-12-26' })
  })
  it('moves a commission by its due date, start following', () => {
    const c = item({ type: 'Commission / Collab', start: '2026-12-01', end: '2026-12-17' })
    expect(movedDates(c, '2026-12-20')).toEqual({ start: '2026-12-04', end: '2026-12-20' })
  })
  it('works across a month and year end', () => {
    expect(movedDates(item({ start: '2026-12-30', end: '2027-01-02' }), '2027-02-27')).toEqual({ start: '2027-02-27', end: '2027-03-02' })
  })
  it('has nothing to move for undated items', () => {
    expect(movedDates(item({ start: null, end: null }), '2026-12-22')).toBeNull()
  })
})
